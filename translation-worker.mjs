import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;
let translator;
let queue = Promise.resolve();
self.onmessage = ({data:{id,text}})=>{
  queue = queue.then(async()=>{
    try {
      translator ||= pipeline('translation','Xenova/opus-mt-en-zh',{device:'wasm',dtype:'q8'});
      const translate = await translator;
      const [{translation_text:translation}] = await translate(text,{max_new_tokens:320});
      self.postMessage({id,translation});
    } catch (error) {
      translator = null;
      self.postMessage({id,error:error.message});
    }
  });
};
