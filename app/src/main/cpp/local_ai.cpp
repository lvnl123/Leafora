#include <jni.h>
#include "llama.h"
#include <algorithm>
#include <atomic>
#include <vector>
#include <string>
#include <memory>
#include <mutex>
#include <stdexcept>
static std::atomic<bool> stopped{false};
static std::once_flag initialized;
static std::unique_ptr<llama_model,decltype(&llama_model_free)> model(nullptr,llama_model_free);
static std::string cached_path;
static std::atomic<bool> loaded{false};
static std::atomic<int> model_loads{0};
extern "C" JNIEXPORT jint JNICALL Java_com_teanotes_app_LocalAi_modelLoadsNative(JNIEnv *,jclass){return model_loads.load();}
extern "C" JNIEXPORT jboolean JNICALL Java_com_teanotes_app_LocalAi_loadedNative(JNIEnv *,jclass){return loaded.load();}
extern "C" JNIEXPORT void JNICALL Java_com_teanotes_app_LocalAi_releaseNative(JNIEnv *,jclass){loaded=false;model.reset();cached_path.clear();}
static bool abort_work(void *) { return stopped.load(); }
static bool progress(float,void *) { return !stopped.load(); }
extern "C" JNIEXPORT void JNICALL Java_com_teanotes_app_LocalAi_cancelNative(JNIEnv *,jclass){ stopped=true; }
// Model cache is touched only by the single process worker. Context/KV memory is per turn.
extern "C" JNIEXPORT void JNICALL Java_com_teanotes_app_LocalAi_generateNative(JNIEnv *env,jclass,jstring path,jbyteArray prompt,jobject callback){
    stopped=false;
    try {
        std::call_once(initialized,[]{llama_backend_init();});
        auto cbcls=env->GetObjectClass(callback);
        auto stage=env->GetMethodID(cbcls,"onStage","(Ljava/lang/String;)V");
        auto set_stage=[&](const char *value){auto s=env->NewStringUTF(value);env->CallVoidMethod(callback,stage,s);env->DeleteLocalRef(s);};
        auto emit=env->GetMethodID(cbcls,"onBytes","([B)Z");
        auto finished=env->GetMethodID(cbcls,"onFinish","(Ljava/lang/String;)V");
        auto fail=[&](const char *msg){auto s=env->NewStringUTF(msg);env->CallVoidMethod(callback,finished,s);env->DeleteLocalRef(s);};
        // Probe Java cancellation before loading; cancel can race with entering this method.
        auto empty=env->NewByteArray(0);bool active=env->CallBooleanMethod(callback,emit,empty);env->DeleteLocalRef(empty);if(!active)return;
        const char *p=env->GetStringUTFChars(path,nullptr);std::string file(p);env->ReleaseStringUTFChars(path,p);
        auto mp=llama_model_default_params();mp.n_gpu_layers=0;mp.progress_callback=progress;mp.use_mmap=true;
        if(cached_path!=file){loaded=false;model.reset();cached_path=file;}
        if(!model){
            set_stage("loading");
            model.reset(llama_model_load_from_file(file.c_str(),mp));
            if(model)++model_loads;
        }
        loaded=bool(model);
        if(!model){fail(stopped?"已停止":"模型加载失败，请检查文件及可用内存");return;}
        set_stage("prefill");
        auto cp=llama_context_default_params();cp.n_ctx=2048;cp.n_batch=128;cp.n_ubatch=128;cp.n_threads=2;cp.n_threads_batch=2;cp.abort_callback=abort_work;
        std::unique_ptr<llama_context,decltype(&llama_free)> ctx(llama_init_from_model(model.get(),cp),llama_free);
        if(!ctx){fail("上下文创建失败，可用内存不足");return;}
        std::string text(env->GetArrayLength(prompt),'\0');env->GetByteArrayRegion(prompt,0,text.size(),reinterpret_cast<jbyte*>(text.data()));
        auto vocab=llama_model_get_vocab(model.get());
        int n=-llama_tokenize(vocab,text.data(),text.size(),nullptr,0,true,true);
        if(n<=0||n>1792){fail("对话过长，请清空对话或缩短问题");return;}
        std::vector<llama_token> tokens(n);llama_tokenize(vocab,text.data(),text.size(),tokens.data(),n,true,true);
        for(int i=0;i<n;i+=128){if(stopped){fail("已停止");return;}int count=std::min(128,n-i);if(llama_decode(ctx.get(),llama_batch_get_one(tokens.data()+i,count))!=0){fail(stopped?"已停止":"提示词处理失败");return;}}
        std::unique_ptr<llama_sampler,decltype(&llama_sampler_free)> sampler(llama_sampler_chain_init(llama_sampler_chain_default_params()),llama_sampler_free);
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_penalties(64,1.1f,0,0));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_top_k(20));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_top_p(.8f,1));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_temp(.7f));
        llama_sampler_chain_add(sampler.get(),llama_sampler_init_dist(LLAMA_DEFAULT_SEED));
        set_stage("decoding");
        bool emitted=false;
        for(int i=0;i<160&&!stopped;i++){
            auto token=llama_sampler_sample(sampler.get(),ctx.get(),-1);if(llama_vocab_is_eog(vocab,token))break;
            std::vector<char> piece(256);int len=llama_token_to_piece(vocab,token,piece.data(),piece.size(),0,false);
            if(len<0){piece.resize(-len);len=llama_token_to_piece(vocab,token,piece.data(),piece.size(),0,false);}
            if(len>0){emitted=true;auto bytes=env->NewByteArray(len);env->SetByteArrayRegion(bytes,0,len,reinterpret_cast<const jbyte*>(piece.data()));bool keep=env->CallBooleanMethod(callback,emit,bytes);env->DeleteLocalRef(bytes);if(env->ExceptionCheck())return;if(!keep){stopped=true;break;}}
            if(llama_decode(ctx.get(),llama_batch_get_one(&token,1))!=0){fail(stopped?"已停止":"生成失败");return;}
        }
        fail(stopped?"已停止":emitted?"":"模型没有生成内容，请重试或改写问题");
    }catch(const std::exception &){auto cls=env->FindClass("java/lang/RuntimeException");env->ThrowNew(cls,"本地推理失败");}
}
