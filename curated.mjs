function paper(source,date,doi,title,authors,tags,model,abstract,pdf=null) {
  return {source,date,doi,title,authors:authors.split(' | '),tags,model,abstract,pdf,citations:null,relevance:9};
}
export const seeds = [
  paper('SSRN','2026-10-03','10.2139/ssrn.7555398','LLM Pricing Agents as Rote Learners','Jinhui Han | Ming Hu | Zishi Zhang',['AI 与运营','定价与收益管理'],[],'研究大语言模型定价代理对已见情境的依赖，以及对新情境的泛化表现。'),
  paper('M&SOM','2026-06-15','10.1287/msom.2026.0118','Incentive Design and Pricing Under Limited Inventory','Ruiting Zuo | Tinglong Dai | Jussi Keppo',['供应链与库存','定价与收益管理'],['博弈与机制设计'],'在库存有限、销售努力不可观测的情况下，研究企业如何联合设计价格和销售激励。'),
  paper('M&SOM','2026-03-26','10.1287/msom.2023.0249','Managing Multitier Inventory Networks with Expediting Under Normal and Disrupted Modes','Yanyang Zhao | John R. Birge | Levi DeValve | Robert R. Inman',['供应链与库存','物流与可持续'],['优化与运筹'],'研究多级库存网络在正常与中断情形下如何利用加急补货响应供应波动。','https://pubsonline.informs.org/doi/pdf/10.1287/msom.2023.0249'),
  paper('M&SOM','2026-02-18','10.1287/msom.2024.0865','Order Ahead for Pickup: Promise or Peril?','Ke Sun | Yunan Liu | Luyi Yang',['服务与产能','平台与渠道'],['排队模型','博弈与机制设计'],'用排队博弈研究提前下单和到店下单共存时，客户的战略行为及服务系统绩效。','https://pubsonline.informs.org/doi/pdf/10.1287/msom.2024.0865'),
  paper('ISR','2023-10-12','10.1287/isre.2022.0119','Dinner at Your Doorstep: Service Innovation via the Gig Economy on Food Delivery Platforms','Geng Sun | Yeongin Kim | Yinliang (Ricky) Tan | Geoffrey G. Parker',['平台与渠道','服务与产能'],['博弈与机制设计'],'研究外卖平台如何调整服务策略并协调多侧参与，以及最低工资监管的福利影响。','https://www.ceibs.edu/sites/portal.prod1.dpmgr.ceibs.edu/files/2023%20ISR%20Gig%20Economy.pdf')
];
export const practices = [
  {title:'补贴退潮后，外卖平台如何留住高峰运力？', source:'财新周刊', date:'2026-09-26', region:'中国', tags:['平台与渠道','服务与产能'], url:'https://weekly.caixin.com/2026-09-26/102488803.html',
    evidence:'财新走访即时零售商家，记录了补贴推高订单量、但部分商家单均实收下降的情况，并追踪平台在补贴停止后的竞争。',
    model:'建立两期排队博弈。第一期平台选择需求补贴和保底接单收入，骑手决定是否进入并承担切换成本。第二期补贴撤回，平台选择跨品类派单比例。研究保底运力与公共运力池何时互补，以及订单下降是否反而延长等待时间。',
    gap:'相邻研究分别考察稳态双边定价、平台服务策略与动态派单。这里待核查的是，需求补贴退出、骑手留存的路径依赖和共享运力能否共同产生新的均衡结果。',
    checked:'2026-12-01', keywords:'food delivery subsidy withdrawal courier retention shared capacity dynamic order allocation', related:[
      ['Dinner at Your Doorstep · ISR','https://doi.org/10.1287/isre.2022.0119'],
      ['Profit or Growth? Dynamic Order Allocation in a Hybrid Workforce · MS','https://doi.org/10.1287/mnsc.2021.4177'],
      ['Coordinating incentives and curb capacity · EJOR','https://doi.org/10.1016/j.ejor.2026.03.004']
    ]},
  {title:'退货仓爆仓时，平台该把免退货退款优先给谁？', source:'Associated Press', date:'2025-12-26', region:'国际', tags:['物流与可持续','平台与渠道'], url:'https://apnews.com/article/18fdd29b69634d9821269b7ed78191ec',
    evidence:'美联社报道了节后退货的再销售与处置问题；此前报道记录了几家大型零售商使用免退货退款，部分零售商根据客户行为及商品回收成本决定资格。',
    model:'建立到货与退货共用处理能力的两期模型。平台根据仓内积压、商品转售价值和客户退货历史，在免退货退款、延迟回收和即时回收之间选择，再考虑商家分担成本的规则。',
    gap:'近期工作已直接研究免退货退款的竞争和政策宽松度，也有实地实验。候选空间是共用处理能力产生的拥堵外部性，如何改变跨商家的退款优先顺序与费用分担。',
    checked:'2026-12-01', keywords:'returnless refunds capacity shared warehouse congestion platform cost sharing reverse logistics', related:[
      ['Lenient or Stringent · SSRN','https://ssrn.com/abstract=5565679'],
      ['The Competitive Role of Returnless Refunds · IJPE','https://www.sciencedirect.com/science/article/pii/S0925527326003208'],
      ['Returnless Partial Refunds · 作者研究页','https://www.chunhuawu.com/research/ai-refunds/'],
      ['免退货退款实践 · AP','https://apnews.com/article/54d94df2f40866020300685db6dd32f9']
    ]}
];
