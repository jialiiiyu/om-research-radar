const reviewed = {
  '10.1287/mnsc.2025.05255': ['数据与创新的互补性及企业增长'],
  '10.1287/opre.2022.0612': ['多类需求到达下可复用资源的在线分配','酒店客房、租车和云算力在服务结束后可以重新分配。研究在需求难以预测、使用时长各异时，如何决定接受哪些请求和保留多少容量。'],
  '10.1287/msom.2024.1224': ['平衡成本与服务：电动汽车换电的充电速率优化','换电站需要保持满电电池供应，同时面对需求波动和充电成本。研究如何利用可调充电速率在服务水平与成本之间取得平衡。'],
  '10.1287/mnsc.2025.03691': ['金融科技创新如何影响传统银行的运营效率与风险？来自专利申请的证据'],
  '10.1287/mnsc.2025.03142': ['用商业信用降低风险：来自双渠道供应商的理论与证据','研究同时通过直销和间接渠道销售的供应商，发现允许买方延期支付在特定条件下反而可能降低供应商风险。'],
  '10.1287/mnsc.2025.04971': ['具有潜在因子和企业特征的定价误差推断理论'],
  '10.1287/opre.2025.1741': ['排序与选择问题中的输入数据采集优化','仿真优化依赖有限样本估计出的输入参数。研究在固定预算下如何依次决策，分配不同类型数据的采集量。'],
  '10.1287/opre.2023.0008': ['拍卖市场中按概率控制参与的均衡','广告平台可调整广告主参加单场拍卖的概率，使预算消耗更均匀。研究多个广告主同时采用该策略时，一价与二价拍卖各自的均衡。'],
  '10.1287/opre.2025.1654': ['一般选择模型下的产品组合规划与库存联合控制','顾客在首选商品缺货后可能转买其他商品。论文在一般顾客选择模型下提出多项式时间方法，联合决策商品组合与库存。'],
  '10.1287/msom.2025.0617': ['税收激励下的企业实物捐赠：均衡分析与政策设计','研究税收优惠如何影响食品企业的运营和捐赠决策，以及利润与消费者剩余，为优惠政策设计提供比较。'],
  '10.1287/msom.2025.0811': ['利用代理指派在线分配吞吐量受限的资源','需要在工作陆续到达时将其分配给不同资源，还要控制各资源相对吞吐要求的偏差。论文研究这种在线指派问题。'],
  '10.1287/mnsc.2024.04791': ['可扩展的即时价格弹性估计','为实时定价决策构建可扩展的非参数弹性估计方法，用控制函数处理价格内生性，并将问题分解为可计算的预测任务。'],
  '10.1287/mnsc.2024.09109': ['在线任务选择：收益速率与剩余价值','资源有限且请求的收益速率和服务时长各异。论文研究容量用尽时，何时继续执行当前任务，何时切换到新任务。'],
  '10.1287/mksc.2023.0518': ['平台信息设计与竞争性定向定价','平台披露消费者信息，卖家据此定向定价。论文结合游戏平台微观数据研究披露哪些信息会改变市场划分和价格竞争。'],
  '10.1287/opre.2025.1889': ['使用学习算法虚假挂单与操纵订单簿'],
  '10.1287/opre.2023.0682': ['先估计再优化：数据驱动优化中的有限样本修正'],
  '10.1287/msom.2025.0660': ['零售业库存生产率与碳排放'],
  '10.1287/msom.2025.0640': ['如何避免过度包装：HelloFresh 服务供应链中的 AI 可持续实践'],
  '10.1287/mnsc.2023.02602': ['缺货与新品成功'],
  '10.1287/mnsc.2025.02206': ['基于距离的配送策略：效率、覆盖和公平'],
  '10.1177/10591478261512635': ['直播电商中消费者的公平诉求'],
  '10.1177/10591478261511731': ['计划生育供应链中的截尾需求估计：预测精度、库存影响与公共卫生结果'],
  '10.1177/10591478261511722': ['融合多源与多模态信息预测服务运营收入'],
  '10.1093/qje/qjae044': ['工作中的生成式人工智能','基于客服中心分阶段部署生成式 AI 助手的记录，论文发现工具提高了平均解决效率，收益主要集中在经验较少和技能较低的员工。'],
  '10.1287/mnsc.2022.03920': ['在线客服中的 AI 互动：来自随机现场实验的证据','研究 AI 辅助对客服效率和客户情绪的影响。机器人先前未能理解客户时，随后由 AI 辅助的人工回应可能降低客户情绪评价。'],
  '10.1287/msom.2023.0607': ['零售门店中的多批保质期与食品浪费'],
  '10.2139/ssrn.7555398': ['作为机械记忆者的大语言模型定价代理','研究大语言模型定价代理对熟悉情境的依赖，以及在新情境中的定价泛化表现。'],
  '10.1287/msom.2026.0118': ['库存有限时的激励设计与定价','在库存有限、销售努力不可观测的情况下，研究企业如何联合设计价格与销售激励。'],
  '10.1287/msom.2023.0249': ['正常与中断状态下含加急补货的多级库存网络管理','研究多级库存网络在正常和供应中断情况下如何运用加急补货，以应对供给变化。'],
  '10.1287/msom.2024.0865': ['提前下单到店自取：机遇还是风险？','用排队博弈分析提前下单与到店下单共存时的客户策略和服务系统绩效。'],
  '10.1287/isre.2022.0119': ['送餐上门：外卖平台通过零工经济开展服务创新','研究外卖平台如何调整服务策略、协调多方参与，并分析最低工资监管的福利影响。']
};

const memory = new Map();
function cacheKey(doi,field) {return 'om-radar-zh-v1-'+field+'-'+doi;}
export function chinese(doi,field) {
  const original = reviewed[doi]?.[field==='title'?0:1];
  if (original) return original;
  const key = cacheKey(doi,field);
  if (memory.has(key)) return memory.get(key);
  try { return localStorage.getItem(key); } catch { return null; }
}
let nativeTranslator;
async function localTranslator() {
  const api = globalThis.Translator;
  if (!api) return null;
  const options = {sourceLanguage:'en',targetLanguage:'zh'};
  try {
    if (nativeTranslator) return nativeTranslator;
    const availability = await api.availability(options);
    if (availability==='available' || ((availability==='downloadable' || availability==='downloading') && navigator.userActivation?.isActive)) {
      nativeTranslator = await api.create({...options,signal:AbortSignal.timeout(45000)});
    }
    return nativeTranslator;
  } catch { return null; }
}
let worker;
let sequence = 0;
const pending = new Map();
function translateWithWorker(text) {
  if (!worker) {
    worker = new Worker(new URL('./translation-worker.mjs',import.meta.url),{type:'module'});
    worker.onmessage = ({data})=>{
      const request = pending.get(data.id);
      if (!request) return;
      pending.delete(data.id);
      if (data.error) request.reject(Error(data.error)); else request.resolve(data.translation);
    };
    worker.onerror = ()=>{
      for (const request of pending.values()) request.reject(Error('翻译模型加载失败'));
      pending.clear();
      worker.terminate();
      worker = null;
    };
  }
  return new Promise((resolve,reject)=>{
    const id = ++sequence;
    const timer = setTimeout(()=>{
      pending.delete(id);
      worker?.terminate();
      worker = null;
      reject(Error('翻译模型加载超时'));
    },90000);
    pending.set(id,{
      resolve:value=>{clearTimeout(timer);resolve(value);},
      reject:error=>{clearTimeout(timer);reject(error);}
    });
    worker.postMessage({id,text});
  });
}
export function abstractExcerpt(text) {
  if (!text) return '';
  const sentences = text.match(/[^.!?]+(?:[.!?]+(?=\s|$)|$)/g) || [text];
  if (sentences.length<=3) return text.slice(0,1050);
  const objective = sentences.findIndex(s=>/\b(we (?:study|model|examine|investigate|develop|consider|analyze|analyse)|this (?:study|paper))\b/i.test(s));
  const result = sentences.findIndex(s=>/\b(we (?:find|show|demonstrate|prove)|our (?:results|findings)|results (?:show|indicate))\b/i.test(s));
  const chosen = new Set([objective<0?0:objective,result<0?sentences.length-1:result]);
  return [...chosen].sort((a,b)=>a-b).map(i=>sentences[i].trim()).join(' ').slice(0,1050);
}
const current = new Map();
export async function translatePaper(paper,field) {
  const cached = chinese(paper.doi,field);
  if (cached) return cached;
  const key = cacheKey(paper.doi,field);
  if (current.has(key)) return current.get(key);
  const text = field==='title'?paper.title:abstractExcerpt(paper.abstract);
  if (!text) return '';
  const run = (async()=>{
    const translator = await localTranslator();
    const translation = await (translator?translator.translate(text):translateWithWorker(text));
    if (!translation?.trim()) throw Error('没有生成译文');
    memory.set(key,translation);
    try { localStorage.setItem(key,translation); } catch {}
    return translation;
  })().finally(()=>current.delete(key));
  current.set(key,run);
  return run;
}
