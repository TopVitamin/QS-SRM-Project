# SAP SRM与SAP Ariba / S/4HANA采购协同竞品调研分析

> 本文基于SAP官方帮助文档（help.sap.com）公开资料整理，聚焦SAP在供应商关系管理、采购协同、物流容器条码与业财对账核销上的核心产品设计与系统边界逻辑，并结合[强盛科技公司业务背景信息](../01-全局背景信息/1.强盛科技公司业务背景信息.md)、[强盛科技SRM项目的背景信息](../01-全局背景信息/2.强盛科技SRM项目的背景信息.md)、[强盛SRM的定义和上下游链路](../01-全局背景信息/3.强盛SRM的定义和上下游链路.md)与[强盛SRM全局业务规则与约束](../01-全局背景信息/4.强盛SRM全局业务规则与约束.md)，输出可降维落地的架构借鉴与一期/二期/远期取舍建议。文中未在SAP公开文档中披露的内部实现细节均已如实标注，不作推测编造。

---

## 一、产品演进与定位

### 1.1 从本地部署SAP SRM向云端Ariba与S/4HANA双轨演进

SAP的企业级采购与供应商协同体系经历了从本地部署外挂系统（On-Premise SRM）向“云端协同网络+数字核心ERP”双轨架构的彻底重构。理解这一演进逻辑，有助于强盛科技在自研ERP一期已运行、金蝶云·星空退守财务底座的前提下，避开早期重型SRM与ERP双边抢权的架构弯路。

早期SAP SRM（Supplier Relationship Management）是基于SAP NetWeaver ABAP/Java技术栈构建的本地化套件，主要解决SAP ERP ECC（MM物料管理模块）界面晦涩、内部员工自助申购（Shopping Cart）不便以及外部供应商无法直接登录内网ERP的问题。依据SAP官方生命周期策略（SAP Note 2881788），SAP SRM 7.0（含EHP2、EHP3与EHP4）作为SAP Business Suite 7的组成部分，主流维护将于2027年12月31日结束，可选扩展维护期为2028年1月1日至2030年12月31日，2031年1月1日起转入客户特定维护阶段，不再主动提供标准补丁与法规更新。

SAP官方路线图并未继续迭代传统SAP SRM，而是将原SRM的能力拆解并迁移至两条现代产品线：

| 演进代际 | 核心产品形态 | 核心架构特征与历史局限 | 演进动因与官方定位 |
| --- | --- | --- | --- |
| 第一代：传统本地套件 | SAP SRM 7.0 + SAP SUS（Supplier Self-Services） | 独立于ECC部署的本地SRM服务器，支持Classic、Extended Classic、Standalone与Decoupled四种技术场景，通过SUS组件向外部供应商暴露Web门户 | 外部协作仍需维护点对点门户与RFC/XI接口；Extended Classic模式下SRM与ERP同时存有采购订单副本，主从同步与变更锁定运维成本高，且主流维护将于2027年底终止 |
| 第二代（云端协同层） | SAP Ariba模块族 + SAP Business Network（原Ariba Network） | 云原生多租户架构；Ariba SLP（供应商生命周期）、Sourcing（寻源）、Contracts（合同）与Buying & Invoicing承担策略与交互前端，SAP Business Network承担跨企业B2B交易网络 | 官方指定的长期替代方案，将供应商注册资质、寻源招投标、PO确认、ASN打包与发票协同彻底云化并网络化，避免每家企业重复建设点对点供应商门户 |
| 第二代（数字核心与集中采购层） | SAP S/4HANA Sourcing & Procurement（含Central Procurement集中采购） | 原生内嵌于S/4HANA核心，提供Fiori现代化界面、Simplified Sourcing简化货源确定与Central Procurement枢纽模式（连接多套S/4HANA/ERP/非SAP后端） | 把原本为了弥补ECC用户体验而外置的内部申购、货源分配与日常运营采购收归ERP数字核心，消除“内部操作还要跳去外挂SRM”的割裂感 |
| 云边连接中枢 | SAP Integration Suite, Managed Gateway（原SAP Ariba Cloud Integration Gateway / CIG） | 运行于SAP BTP（Business Technology Platform），配合SAP Cloud Connector穿透内网，提供标准cXML/IDoc/OData报文映射 | 替代早期脆弱的点对点中间件定制，统一治理S/4HANA（含2021/2022/2023/2025等认证版本）与Ariba/Business Network之间的主数据与交易单据流 |

### 1.2 核心定位与目标客群画像

在当前SAP产品体系中，**SAP S/4HANA是后端权威账务与执行中枢（System of Record）**，**SAP Ariba与SAP Business Network是面向外部供方的交互协同网络（System of Engagement）**。两者合围后覆盖全品类采购，但重心和强盛科技存在明显的客群量级差异：

| 对比维度 | SAP SRM / Ariba + S/4HANA协同体系 | 强盛科技（2023年供应链深化期） |
| --- | --- | --- |
| 目标客群 | 跨国大型集团、全球500强、复杂离散/流程制造及多法人多ERP跨国架构企业 | 年营收5至8亿元的3C数码品牌链主（GaN快充、数据线、移动电源），研发设计与运营在深圳，生产委托200余家珠三角代工及主料厂 |
| 核心业务诉求 | 全球合规税制（多国电子发票、跨境税务）、复杂战略寻源与反向竞价、跨法人集中采购（Central Procurement）、外协委外耗料核销（Subcontracting）与VMI寄售 | 管住“准入合同与供货关系拦截、SRM单源建单与PC/H5限时确认、跨仓通用外箱码与分仓预约/直送签收、严格对齐ERP入出库和预付扣款的对账推金蝶” |
| 集成底座 | 后端以SAP S/4HANA或SAP ECC为主体，配合SAP EWM/TM/YL及FI总账 | 自研ERP一期（主数据池、履约单收口与逻辑库存）、海外四仓自研WMS、深圳主仓第三方WMS、东莞第三方菜鸟仓，以及金蝶云·星空财务底座 |

---

## 二、双端架构与集成协同模式

SAP体系最值得拆解的架构经验，在于它如何在“企业内部采购协同”与“外部供应商交互”之间划定物理系统、主从单据与数据隔离的边界。

### 2.1 企业内部采购端与外部供应商门户的边界划分

在SAP传统SRM阶段，系统提供了四种著名的集成部署模式，用于界定“采购订单到底以谁为主”。而在现代S/4HANA与SAP Business Network架构中，这一边界演化为“内网核心+云端协同网关”的双层隔离：

1. **传统SAP SRM的四种部署模式对比**：
   - **Classic Scenario（经典模式）**：员工在SRM提交Shopping Cart并审批后，后续主单据（PR或PO）直接在后端ERP（MM）生成并处理，ERP是PO的唯一主导系统；SRM仅承担类似“内部采购门户前端”的申购与初步寻源入口。
   - **Extended Classic Scenario（扩展经典模式）**：Shopping Cart和Leading PO（主导采购订单）均在SAP SRM本地创建，审核完成后自动复制（Replicate）一份副本至后端ERP用于预算承诺与收货入账。SAP官方文档明确约定，该模式下**SRM中的PO是主导订单，严禁在后端ERP直接修改PO**，所有变更必须从SRM发起同步。
   - **Standalone Scenario（独立模式）**：所有申购、本地PO、收货与发票校验全部在SRM本地完成，仅把最终财务承诺与应付凭证推入后端财务系统，主要适用于零星间接物料与服务采购，不适用于制造生产库存账。
   - **Decoupled Scenario（解耦混合模式）**：同一张购物车的不同物料行按品类配置路由，部分走Standalone本地闭环，部分下推后端ERP执行。

2. **现代S/4HANA + SAP Business Network双端协同模式**：
   - **企业内部端（S/4HANA Fiori + Ariba Buyer Portal）**：采购员、计划员与财务在S/4HANA与Ariba买方工作台完成核心主数据维护、PO创建/发布、对账异常审批与财务总账过账。对于外部供应商提交的超容差订单确认（Order Confirmation Deviation），买方在SAP Business Network Buyer Portal的Supply Chain Monitor集中审批；在买方拍板前，异常确认被拦截在云端协同门户，不会直接写入S/4HANA。
   - **外部供应商端（SAP Business Network Supplier Portal + 移动端 + 直连API）**：
     - **Web桌面门户（PC端）**：供应商通过独立的ANID（Ariba Network Identifier）多租户账号登录，所有PO、ASN、退货、发票与付款状态严格按买卖双方的交易关系（Trading Relationship）隔离。门户原生支持**PO-Flip**交互模式（基于已收到的PO一键翻转生成Order Confirmation、Ship Notice或Invoice，减少手工错填）。面向具备IT能力的大供应商，还支持通过cXML/EDI直连系统报文。
     - **SAP Business Network Supplier Mobile App（移动端）**：官方提供iOS与Android移动应用，聚焦移动端通知触达、单据状态查看与轻量审批跟踪；SAP官方帮助文档同时指出，复杂供应链配置、自定义布局及高级打包（Advanced Packaging with Handling Units）等重度操作仍限定或优化在桌面Web门户执行。
     - **非入网方临时协同入口（Guest User机制）**：针对尚未正式入驻网络的承运商，SAP Business Network for Logistics在月台预约场景（Dock Appointment Scheduling）提供Guest User安全链接（动态或静态URL），允许承运商凭货运单（Freight Order）或参考PO号验证身份后自助约槽，无需先走完整入驻流程。

### 2.2 内部ERP端、集成网关与外部协同门户职责边界

| 架构层级 | 代表系统/组件 | 承担的核心职责 | 明确不越界的边界 |
| --- | --- | --- | --- |
| 企业内部数字核心（System of Record） | SAP S/4HANA（MM-PUR / EWM / FI） | 物料与Business Partner权威主数据、PO/Contract/PIR/Source List、实物收货过账（GR）、逻辑与物理库存账、三单匹配过账（MIRO）及总账清账 | 不直接向外部供应商暴露内网界面；在受控协同场景下，不绕过异常审批墙强行覆盖买方在网络层协商中的单据快照 |
| 云边集成中枢 | SAP Integration Suite, Managed Gateway + Cloud Connector | 承担S/4HANA与Ariba/Business Network之间的异步队列、报文格式转换（IDoc/OData ↔ cXML）、字段映射与重传监控 | 不做业务规则终局裁决，不维护独立业务台账 |
| 外部协同网络（System of Engagement） | SAP Ariba SLP + SAP Business Network（含Logistics） | 供应商注册与资质问卷、PO发布与确认偏离拦截、ASN打包向导与SSCC箱码生成、独立月台预约、PO-Flip发票提交与状态回显 | 不自建真实库存余额账，不直接生成财务法定应付凭证，不替代后端WMS/EWM执行物理上架与库位作业 |

---

## 三、核心大模块与二级小模块拆解

### 3.1 模块全景拆解表

下表按“大模块—二级小模块—核心业务对象与控制机制”梳理SAP SRM向Ariba与S/4HANA演进后的完整协同版图：

| 一级大模块 | 二级小模块 | 核心单据/主数据对象 | 官方权威控制机制与规则要点 |
| --- | --- | --- | --- |
| 供应商生命周期与准入（SLP） | 供应商注册与准入认证 | Supplier Request、Registration、Qualification问卷、Business Partner（BP） | SLP作为互动前端收集资质问卷并映射BP字段；达到注册或准入里程碑后触发自动/手动同步至ERP生成或更新BP主数据，通过`Request_In`与`Confirmation_Out`异步回执及`DRFOUT`监控集成状态 |
| 供应商生命周期与准入（SLP） | 合同管理与效期控制 | Ariba Contracts（合同工作区）、S/4HANA Contract / Outline Agreement | 支持框架数量合同、金额合同与交货计划协议（Scheduling Agreement）；合同条款可同步至ERP作为下单价格与效期依据 |
| 货源主数据与供货控制（Sourcing & MM） | 采购信息记录与货源清单 | Purchasing Info Record（PIR）、Source List、Quota Arrangement | PIR绑定“物料×供应商×采购组织×工厂”维护净价、计划交期与容差；Source List限定特定工厂物料在有效期内允许/固定/冻结的货源（指向PIR或框架协议）；开启工厂级Source List强制校验后拦截清单外下单 |
| 采购订单协同（PO Collaboration） | PO发布与Order Confirmation（OC） | Purchase Order（PO）、Order Confirmation（OC）、cXML `<ControlKeys>` | 支持整单或行项目级确认、拒绝与改期/改量/改价；配置`CSC-7582`偏离审批后，超容差OC按行触发异常告警并截留在Network层，待买方Approve / Approve and Update / Reject后再决定是否更新ERP |
| 物流发运与容器协同（ASN & HU/DAS） | 提前发货通知与高级包装（HU/SSCC） | Ship Notice（ASN）、Packaging Instructions、Handling Unit（HU）、SSCC、Inbound Delivery | 支持多级嵌套HU（箱→托盘）；可强制要求符合GS1 18位校验位规则的SSCC容器码；ASN提交后自动在S/4HANA创建Inbound Delivery（内向交货单）推EWM/WMS |
| 物流发运与容器协同（ASN & HU/DAS） | 仓库月台预约（DAS） | Dock Appointment、Loading Point、Freight Order | 由独立套件SAP Business Network for Logistics承载，维护月台与时段产能，支持承运商按运输工具/危险品等属性过滤可用月台并自助约槽，对接SAP TM/EWM/YL |
| 收货与退货协同（GR & Returns） | 收货回传与PO历史更新 | Goods Receipt（GR）、Material Document、Purchase Order History（`EKBE`逻辑） | 后端过账GR后回传至Business Network更新PO实收状态；支持基于PO行的逐笔收货追踪 |
| 收货与退货协同（GR & Returns） | 采购退货协同 | Return PO、Material Document（122 / 161）、Return Delivery | 支持移动类型122（针对已收货凭证无交货单退货）与移动类型161（退货采购订单，分带交货单与不带交货单两类）回传协同 |
| 发票校验与结算清账（LIV & Settlement） | 三单/四单匹配与容差控制 | PO、GR、Quality Inspection/SES、Vendor Invoice（IR / MIRO） | 支持GR-Based Invoice Verification（发票行锚定具体GR凭证）；`OMR6`定义`PP`、`DQ`、`DW`、`BD`等容差键，超限自动打Payment Block并入`MRBR`人工释放 |
| 发票校验与结算清账（LIV & Settlement） | 贷项凭证、后续借贷与预付款冲抵 | Line-Item Credit Memo、Subsequent Debit/Credit、Advance Payment（`<DownPayment>`） | 贷项凭证回补可开票与已收货额度；价格调整类凭证映射ERP后续借贷只调金额不改数量；预付款按行推ERP支付，但标准集成下`MIRO`不自动清账，需FI侧`F-44`/`FB1K`/`F.13`人工或批处理核销 |

### 3.2 核心机制深度拆解

#### （1）端到端P2P单据链与“供应商×物料”供货控制（Contract / PIR / Source List）

在SAP S/4HANA体系中，采购下单必须依托“框架协议（Outline Agreement）、采购信息记录（PIR）与货源清单（Source List）”构成的供货控制网逐级校验：

1. **Contract与Scheduling Agreement的分化**：
   - **Contract（合同）**分为Quantity Contract（数量合同）与Value Contract（价值合同），属于长期框架承诺，不直接发运货物，实际执行时需引用合同生成具体PO（Release Order）扣减合同额度。
   - **Scheduling Agreement（交货计划协议）**面向大宗连续补货或JIT制造，只需维护一份主协议，后续直接滚动下发Delivery Schedule（预测/JIT交货计划行）驱动发运，无需反复签发独立PO。
2. **Purchasing Info Record（PIR，采购信息记录）**：
   PIR是连接“物料（Material）”与“供应商（Supplier）”的核心桥梁，精确落在`物料 × 供应商 × 采购组织 × 工厂`维度，沉淀含税/净价条件记录（Conditions）、计划交货时间（Planned Delivery Time）、最小订购量（MOQ）、标准包装与交货容差上限。下达PO时系统自动从有效PIR带出价格与交期快照。
3. **Source List（货源清单）与S/4HANA Simplified Sourcing**：
   Source List按`物料 × 工厂`维度限定在特定有效期（Valid From/To）内允许采购的合法源，每条记录可指向一个PIR或一个Contract/Scheduling Agreement，并可标记`Fixed`（固定货源）或`Blocked`（冻结禁用）。当工厂启用“强制货源清单（Source List Requirement）”时，任何未维护在有效期清单内的“供应商×物料”组合在创建PO或MRP转单时均被硬性拦截。S/4HANA引入Simplified Sourcing（SAP Note 2268069）后，在未开启工厂级强制清单校验的前提下允许系统直接读取有效PIR或框架协议作为合法货源，若存在多个合法源则结合`Fixed`标识与Quota Arrangement（配额协议）择优确定。

#### （2）PO Confirmation（OC）四层容差体系与偏离审批隔离

为了防止供应商在回签订单时随意修改交期、缩减数量或悄悄涨价直接击穿ERP计划与成本控制，SAP Business Network在订单确认（Order Confirmation）环节建立了“四层容差优先级 + 偏离拦截审批”机制（基于官方`CSC-7582`等特性文档）：

1. **四层容差判定优先级（由高到低）**：
   - 第一层：PO行项目级cXML `<ControlKeys>`与`<Tolerance>`元素中声明的特定容差；
   - 第二层：PO抬头级（Header Level）cXML声明的容差（主要用于交期窗口）；
   - 第三层：针对特定供应商组（Supplier Group）配置的交易规则；
   - 第四层：买方组织级的默认交易规则（Default Transaction Rules）。
2. **偏离拦截与Buyer处理流（`CSC-7582`）**：
   当买方勾选规则“Allow suppliers to send order confirmations that do not comply with defined tolerances and require buyer approval”并选择单级或多级审批后，供应商提交的OC若在数量、交货日期或单价任一维度超出容差，**该OC不会立即透传至后端ERP**，而是按行在买方门户的Supply Chain Monitor生成“Order Confirmation Deviation Approval Alert”（单行可同时触发多项偏离，例如同时偏离数量和交期）。买方审批人审查后可执行三类动作：**Approve**（批准确认生效）、**Approve and Update**（批准并反向更新PO/ERP对应参数）或**Reject**（驳回并邮件通知供应商重确认）。此外，在版本修订时，未超容差且确认数量未超出新版PO的行可保留原有确认状态，减少供应商重复确认工作量（官方文档明确该偏离审批特性仅支持物料行，不支持服务行）。

#### （3）ASN与HU（Handling Unit）/ SSCC标准外箱容器码机制

在多仓、多物流节点场景下，SAP不让供应商只报一个汇总发货数量，而是通过**Advanced Packaging with Handling Units（`CSC-7867`）**把物理包装单元与条码标准化前置到ASN阶段：

1. **Handling Unit（HU，处理单元）的物理语义**：
   HU指代“包装材料（如纸箱、托盘）+ 内部所装物料”构成的物理物流单元，SAP Business Network支持多级嵌套HU结构（例如：单品装入内箱，多只内箱打入外箱或托盘）。
2. **GS1 SSCC（Serial Shipping Container Code）强制编码与校验**：
   买方开启`Allow suppliers to use advanced packaging on ship notices`及`Require suppliers to provide a Global Individual Asset ID for line items on ship notices that conforms to the Serial Shipping Container Code (SSCC) format`规则后，系统强制要求每个独立物流单元具备全局唯一的18位GS1 SSCC码，且SAP Business Network内置校验位算法校验SSCC合法性。
3. **打包向导与仓库透传**：
   买方可通过Excel模板向网络上传Packaging Instructions（包装指令）并设定自动编号规则（官方说明：HU自动编号仅在Ariba Network UI界面支持）；供应商建ASN时点击**Pack Items**启动向导，按指令完成装箱分托并在线打印携带SSCC条码的运输标签。ASN提交后，包含完整HU层级与SSCC码的报文经Managed Gateway推送S/4HANA自动创建Inbound Delivery（内向交货单），后续SAP EWM或外接WMS在月台直接扫描外箱SSCC码即可整箱/整托完成核对收货，避免人工拆箱手抄批号。

#### （4）GR收货回传、PO历史追踪与采购退货机制

1. **GR回传与PO History**：
   仓内依据Inbound Delivery完成实物清点与上架过账后，S/4HANA生成Goods Receipt（Material Document），并将实收数量、收货日期与关联凭证号回传至SAP Business Network。该记录写入S/4HANA的Purchase Order History（采购订单历史，如经典逻辑表`EKBE`与CDS视图`I_PurchaseOrderHistoryAPI01`），买卖双端均可实时追踪每条PO行“已订购—已确认—已发运（ASN）—已实收（GR）—已开票（IR）”的精确勾稽关系。
2. **退货协同（Returns Collaboration）**：
   依据SAP Managed Gateway官方文档，采购退货协同支持三种核心模式：移动类型`122`无交货单退货（基于已收货凭证直接退回供应商，扣减库存并触发贷项协同）、移动类型`161`无交货单退货采购订单（Return PO），以及移动类型`161`带交货单退货采购订单。

#### （5）三单/四单匹配、标准容差键（Tolerance Keys）及预付/扣款冲抵

SAP应付结算严密性的核心在于**Logistics Invoice Verification（LIV，物流发票校验，事务码`MIRO`）**与**GR-Based Invoice Verification（基于收货的发票校验）**的组合约束：

1. **三单匹配与四单匹配定义**：
   - **三单匹配（3-Way Match）**：校验`Purchase Order（单价与条款） ↔ Goods Receipt（实收数量） ↔ Invoice Receipt（发票数量、单价与总额）`。
   - **四单匹配（4-Way Match）**：在三单基础上引入第4重控制凭证，即**质检放行结果（Quality Inspection）或服务验收单（Service Entry Sheet / Acceptance）**，确保不仅货到仓，且经质量/验收合格后才放行付款。
   - **GR-Based Invoice Verification（`GR-Based IV`标识）**：在PO行启用该标识后，发票不再只对比PO累计总数，而是强制一对一锚定每一笔具体的GR收货凭证（例如一次PO分三批到货形成三张GR，发票必须分拆绑定对应GR行），并在未过账GR前禁止开票核销。
2. **SAP标准容差键（事务码`OMR6`，依据SAP官方Help Portal文档）**：

| 容差键 | 官方名称 | 校验公式与触发机制 | 超限后系统行为 |
| --- | --- | --- | --- |
| `PP` | Price variance（价格偏差） | 校验发票行金额与`开票数量 × 订单净价`的绝对值及百分比上下限；在后续借/贷（Subsequent Debit/Credit）场景下按累计开票总额重算单价偏差 | 超过容差上限时允许过账但自动打上Payment Block（付款冻结标识，如`RSEG-SPGRP`），需在`MRBR`人工释放 |
| `PS` | Price variance: estimated price（估算价格偏差） | 仅针对标注为“估算价”的PO行校验发票值与`开票数量 × 订单价`偏差 | 同上，超限触发预警或付款冻结 |
| `PC` / `KW` | 合同价格偏差 / 计划交货成本条件值偏差 | `PC`校验参考合同开票的单价偏差；`KW`校验运费等计划交货成本与`开票数量 × (计划交货成本/计划数量)`的偏差 | 超限触发价格/成本冻结 |
| `DQ` | Exceed amount: quantity variance（数量超额金额偏差） | 已定义且已过账GR时，计算`订单净价 × [本次开票数量 - (累计已收货数量 - 累计已开票数量)]`；未定义GR时对比订单数量；同时校验绝对值与百分比上下限 | 兼顾“低价物料允许较大比例尾差、高价物料严控绝对金额”；超限打数量冻结（`RSEG-SPGRM`） |
| `DW` | Quantity variance when GR quantity = zero（零收货数量偏差） | 若PO行要求GR但尚未过账任何收货，计算`订单净价 × (本次开票数量 + 累计已开票数量)`并与绝对上限对比 | **若未维护`DW`放行，系统默认直接冻结任何尚未收货的发票**，防止未收货先付款 |
| `BD` | Form small differences automatically（自动处理小额差异） | 校验整张发票借贷净差额是否处于绝对容差上限内 | 容差内自动生成`Expense/Income from Small Differences`差异行（`DIF`科目）平衡过账；**超过`BD`上限时系统直接拒绝过账** |
| `AN` / `AP` | 无订单参考 / 有订单参考行项目金额上限 | 校验单行发票总金额是否超出公司代码设定的绝对上限 | 超限触发金额冻结（`RSEG-SPGRS`） |
| `BR` / `BW` | 订单价格单位（OPUn）比例偏差 | 分别在IR先于GR（`BR`）或GR先于IR（`BW`）时校验开票单位与订单/收货单位换算比例 | 超限打单位换算冻结（`RSEG-SPGRG`） |
| `ST` | Date variance（日期偏差：`金额 × 天数`） | 计算`行金额 × (计划交货日期 - 发票录入日期)`并校验绝对上限 | 防止供应商提前过早开票，高金额发票容忍天数更短 |
| `VP` | Moving average price variance（移动平均价偏差） | 库存过账导致的物料移动平均价波动百分比校验 | 触发价格波动提示/阻止，保护存货成本核算口径 |

3. **贷项凭证、扣款与预付款冲抵（官方已知限制揭示）**：
   - **贷项凭证与后续借贷**：供应商在SAP Business Network可提交**Line-Item Credit Memo**（关联原发票或PO退货，释放对应收货单的可开票数量）以及**Price-Adjustment Credit/Debit Memo**（价差调整，映射ERP的Subsequent Credit / Subsequent Debit，仅调整金额不改变已开票数量）。
   - **预付款机制与关键断点**：SAP Ariba支持在PO通过`<DownPayment>`元素定义预付要求，并由买方在Ariba侧审批预付款申请单导出至SAP ERP完成预付过账（官方限制：ERP仅支持PO行级预付，不支持单笔预付跨多张PO）。**尤为关键的是，SAP官方文档（Advance Payment Limitations）明确指出ERP端存在自动清账断点**：在标准ERP集成中，即使通过`MIRO`过账了关联PO的发票并在Ariba做了预付调整（生成Vendor Invoice与Advance Payment Clearing Document），SAP ERP仍不会在`MIRO`过账时自动完成Down Payment、Clearing Document与Invoice三者的清账，三份凭证在供应商账户下均保留Open状态，财务必须额外进入FI模块运行事务码`F-44`、`FB1K`或批处理`F.13`手工核销清账。

---

## 四、关键业务链路与“前端协同vs后端ERP解耦”黄金法则

### 4.1 端到端单据流与异常隔离机制

下图展示SAP S/4HANA与SAP Business Network通过Managed Gateway实现的端到端协同链路，以及超容差偏离和三单匹配阻塞在其中的防护位置：

```mermaid
sequenceDiagram
    participant SUP as "供应商（Business Network门户 / cXML）"
    participant BN as "SAP Business Network（外部协同云）"
    participant GW as "Managed Gateway（云边集成中枢）"
    participant ERP as "SAP S/4HANA（MM-PUR / EWM / FI）"

    ERP->>ERP: 1. 基于有效Contract / PIR / Source List生成PO
    ERP->>GW: 2. 发送已审批PO（含容差ControlKeys与包装指令）
    GW->>BN: 3. 路由PO至供应商ANID租户
    BN->>SUP: 4. 展示PO供PO-Flip确认
    SUP->>BN: 5. 提交Order Confirmation（OC）

    alt OC在容差范围内
        BN->>GW: 6a. 实时透传OC
        GW->>ERP: 7a. 更新PO确认状态（AB/LA）
    else OC超出数量/交期/单价容差（CSC-7582）
        BN->>BN: 6b. 拦截在云端并触发Deviation Alert，不写入ERP
        Note over BN,ERP: 买方在Supply Chain Monitor审批：Approve / Approve and Update / Reject
    end

    SUP->>BN: 8. 通过Pack Items向导生成含18位SSCC的HU与ASN
    BN->>GW: 9. 发送ASN及HU嵌套结构
    GW->>ERP: 10. 自动创建Inbound Delivery推EWM/WMS
    ERP->>ERP: 11. 扫码SSCC完成实物收货过账GR（写入PO History）
    ERP-->>BN: 12. 回传GR实收结果与退货凭证（122/161）
    SUP->>BN: 13. 基于GR执行PO-Flip创建发票/贷项凭证
    BN->>GW: 14. 校验基础规则后推送发票至S/4HANA
    ERP->>ERP: 15. MIRO执行GR-Based IV与OMR6容差校验（PP/DQ/DW/BD）
    Note over ERP: 超限自动Payment Block入MRBR；预付需FI端F-44/F.13手工清账
```

### 4.2 SAP状态流转与单源主控边界

为了直观对比“单源主控”与“异常隔离”，以下`flowchart TD`展示SAP采购订单确认、发运、收货与发票核销的核心拦截门禁：

```mermaid
flowchart TD
    S0["后端ERP创建PO（校验PIR / Source List / 有效合同）"] --> S1["发布至SAP Business Network"]
    S1 --> D1{"供应商提交OC是否超容差?"}
    D1 -->|否| S2["OC透传ERP生效，解锁ASN创建"]
    D1 -->|是| S3["云端暂存拦截，生成Deviation Alert"]
    S3 --> D2{"买方在Supply Chain Monitor审批?"}
    D2 -->|Approve / Approve and Update| S2
    D2 -->|Reject| S1

    S2 --> S4["供应商建ASN并生成HU / SSCC标签"]
    S4 --> S5["ERP生成Inbound Delivery并由WMS扫码收货"]
    S5 --> D3{"仓库过账GR结果"}
    D3 -->|正常或差异收货| S6["生成GR凭证写入PO History并回传云端"]
    D3 -->|需实物退厂| S7["发起122或161退货链并同步云端"]

    S6 --> S8["供应商参考GR开具发票或价差贷项"]
    S7 --> S8
    S8 --> D4{"MIRO三单/四单与OMR6容差校验?"}
    D4 -->|全部通过或BD小额尾差自动平衡| S9["过账生成应付凭证并释放付款队列"]
    D4 -->|触发PP/DQ/DW等超限| S10["打Payment Block进入MRBR人工释放"]
```

### 4.3 总结提炼：“前端协同vs后端ERP解耦”五条黄金法则

1. **System of Engagement与System of Record物理职责分离**。供应商注册认证、资质附件审查、交互式改期协商与异常缓冲全部放在前端协同平台；ERP与财务底座只负责权威主数据、库存账、交易事实凭证与法定总账，绝不因为外部协同界面频繁交互而把未成熟数据直接写进核心业务表。
2. **未确认与超容差单据必须设置前端隔离墙**。无论是SAP SRM Extended Classic的“SRM主控锁定”，还是SAP Business Network的“OC偏离拦截审批（`CSC-7582`）”，核心目的都是阻止未达成合意或超出容差的废单污染ERP履约与MRP台账。
3. **协同预告单与仓库执行指令严格分离**。供应商在前端提交的ASN只是发运预告，只有经过ERP校验可发额度并转化为后端交货单（SAP Inbound Delivery，对应强盛《`CGSHTZ`》），仓库才能据此执行扫码收货与库存过账；前端协同层不得绕过ERP直接发收货指令。
4. **容器编码与底层仓库系统解耦透传**。SAP用GS1 18位SSCC作为跨组织、跨仓库识别容器的通用数据标准，箱号与内装SKU/批次随ASN进ERP交货单再下发各仓EWM/WMS。只要统一了容器码数据结构与随单透传路径，前端无需感知后端到底接的是自研WMS还是第三方WMS。
5. **开票与结算严格锚定已审核收货事实（GR-Based IV），容差小额自动化与大额阻断分层**。严禁以ASN发运数量或PO下单总数直接替代实收凭证结算；同时通过类似`BD`（极小尾差自动处理）与`PP`/`DQ`/`DW`（价量硬控阻断）的分层规则，兼顾财务对账精度与月底结账效率。

---

## 五、对强盛SRM的架构借鉴与降维落地建议

强盛科技是一家年营收5至8亿元、管理200余家珠三角代工厂与核心主料厂的3C品牌链主，后台已有自研ERP一期、自研海外四仓WMS、深圳自营主仓第三方WMS、东莞第三方菜鸟仓与金蝶云·星空财务底座。直接照搬SAP Ariba与S/4HANA的全套重型模块会造成严重的“大炮打蚊子”与主数据分裂，正确的策略是**吸收其经受过工业级验证的四大架构内核，同步做彻底的轻量化降维，并死守强盛一期/二期/远期演进边界**。

### 5.1 四大核心架构的降维吸收方案

#### 1. 货源控制降维：用“有效合同 + 供货准入”替代SAP重型PIR/Source List/配额体系
- **SAP原型**：物料主数据 × 供应商 × 工厂维度的PIR + Source List + Quota Arrangement + Scheduling Agreement，需维护数十个MRP与采购组织配置参数。
- **强盛降维落地**：强盛不自建工厂，采购覆盖成品、半成品（PCBA、定制壳体）及核心主料/包材（电芯、主控芯片、定制包装），不纳管零碎BOM辅料。因此直接砍掉Scheduling Agreement滚动计划协议与自动配额计算，在强盛SRM一期只保留两把轻量硬锁：
  - **编码共用池**：新供应商准入审核通过后同步ERP共用唯一`SUP`编码；全新外采商品准入通过后同步ERP共用`SP`编码；存量3,500个SKU期初从ERP同步，新增二供直接在SRM引用既有`SP`编码增绑“供应商×商品”供货关系，严禁另编第二套编码。
  - **下单双前置硬拦截**：在SRM新建PO时，强制校验“供应商状态正常 + 存在有效期内已审查通过的合作合同 + 订单明细商品均已建立对该供应商的供货准入关系（含MOQ、标准交期、含税协议价）”，任一不满足即硬性阻断，下单自动带出含税协议价并固化交易快照。

#### 2. PO确认前置隔离降维：用“SRM单源确认后推ERP + H5快反”替代双边复杂集成
- **SAP原型**：Extended Classic全量双库复制或Business Network四层cXML容差审批，运维与报文纠错成本极高。
- **强盛降维落地**：针对强盛200余家珠三角工厂产线/仓库人员不便用电脑、此前微信发PDF口头催单频繁失控的痛点，一期采取比SAP更干净的**单源正向建单隔离模式**：
  - 采购在SRM创建PO（受合同与供货准入双校验）并完成内部单级审核后，先发至供应商PC端与**独立H5移动端**限时响应（基准24小时，PC与H5权限状态完全等效，超时仅高亮预警、**严禁自动默认确认**）。
  - 若供应商拒绝接单须填原因，若提交交期建议须经采购在SRM审批接受；**只有供应商最终确认接单后，SRM才按唯一业务幂等键一对一推送强盛ERP生成正式履约订单（`CGDD`）并固化成交快照**。未收货前的合规变更与未发余额关闭同样由SRM单源主控同步ERP，从根本上消灭双端改单打架。
  - **二期平滑演进**：二期再借鉴SAP Central Procurement的反向路由思路，补齐“ERP基于补货计划建单反向推SRM协同”能力。

#### 3. 通用外箱码与分仓调度降维：用“跨仓通用标准外箱码 + 轻量化分仓预约”替代多级SSCC向导与独立DAS系统
- **SAP原型**：独立的SAP Business Network for Logistics（Dock Appointment Scheduling）+ Excel导入多级嵌套HU打包指令 + 18位GS1 SSCC码。
- **强盛降维落地**：强盛拥有深圳宝安自营主仓（第三方WMS）、东莞菜鸟仓（三方托管）、指定合作代工厂（ERP代工逻辑仓）及海外四自营仓（自研WMS，通过头程调拨承接源头批次），不需要单独采购TMS/DAS系统，也不需要强迫珠三角中小配件厂配一套复杂的跨级打托向导：
  - **跨仓通用外箱码透传**：供应商按ERP可发额度（严禁超量，**不设超收容差**）分批建ASN并录入产品批号，在PC门户生成**跨仓通用标准外箱码**（仅包含唯一箱号及`PO行 + SKU + 数量 + 产品批号`核心字段，强制各箱数量之和严格等于ASN发货行数量）。箱码明细随ASN进ERP转化成《`CGSHTZ`》后下发深圳主仓、东莞菜鸟仓及海外仓，实现跨仓兼容扫码与源头批号透传。
  - **三类目的地分治协同**：深圳自营主仓在SRM轻量化内置月台时段预约与仓管审批，解决货车抢月台；东莞三方托管仓仅在SRM报备ETA，不干预外部托管排班；半成品与核心主料直送加工厂时，在SRM登记发运并留存签收凭据，由ERP代工逻辑仓确认生成《`CGRK`》参与结算，SRM严禁介入加工厂内部BOM损耗与领料核销。

#### 4. 严密业财对账降维与预付短板补齐：以`CGRK`/`CTCK`为锚，线上闭环冲抵并直推金蝶
- **SAP原型**：GR-Based IV严控“无收货不结算”与`OMR6`容差键拦截，但标准SAP ERP与Ariba在预付冲抵上存在“需切回FI手工`F-44`/`F.13`清账”的割裂。
- **强盛降维落地**：吸收SAP“只认已审核实收凭证、禁止对账改价改量”的铁律，同时结合国内数电票普及与金蝶云·星空底座补齐预付冲抵链路：
  - **锁定唯一入账口径**：强盛SRM对账单只归集ERP已审核《采购入库单（`CGRK`）》与《采退出库单（`CTCK`）》（包括ERP发起`CGTH`→`CTFHTZ`→`CTCK`退货链结果），严格禁止按ASN或预约数直接结账，采供双方在对账页面均不可手动篡改入库数量和单价，有差异必须标注原因退回源头核实后重取。
  - **对账公式与预付线上闭环**：直接按`已审核采购入库金额 - 已审核采退出库金额 ± 审核通过的扣款/费用调整项 - 本期冲抵预付款`计算应结金额。预付款凭有效合同与已确认PO申请，并在后续对账单自动挂接冲抵扣减，消除SAP标准集成下的手工二次清账断点；双方对账确认后才开放开票申请与数电票/纸票预校验（借鉴`BD`理念设小额尾差处理规则，具体阈值在需求调研阶段拍板）。
  - **一期与二期打款清晰切分**：一期财务线下网银打款后在SRM登记回单并标记生成正式《付款单》，携带已确认对账结算单、发票信息及关联`CGRK`/`CTCK`单号幂等推送金蝶云·星空完成应付核销与法定凭证；二期再升级银企直联自动打款与税控查验自动化。

### 5.2 SAP能力映射与强盛SRM一期/二期/远期裁剪决策表

为防止研发或需求团队在借鉴SAP时出现范围膨胀，下表严格按强盛全局基线定义每一项SAP能力的去留与建设阶段；同时明确一期集成口径：架构与契约按生产级跨系统集成定义，一期产品原型与演示阶段中，自研ERP、各仓WMS与金蝶云·星空均采用内置Mock接口模拟联调，后续生产落地平滑切换真实API。

| SAP生态能力域 | SAP典型组件/机制 | 强盛SRM映射决策 | 归属阶段 | 落地边界与裁剪理由 |
| --- | --- | --- | --- | --- |
| 供应商准入与主数据同步 | Ariba SLP Registration/Qualification ↔ S/4HANA BP | **吸收降维** | **一期** | 保留资质审查、状态分级（合格/观察/暂停/淘汰，异常仅断新单不断在途）与同步ERP共用唯一`SUP`编码；砍掉跨国合规问卷与复杂多级会签 |
| 合同管理与效期控制 | Ariba Contracts + S/4HANA Contract | **吸收降维** | **一期** | 保留框架合同/采购合同上传审查归档、到期预警与下单前置硬拦截；二期再接第三方CA电子签章直连 |
| 货源主数据与协议价 | PIR + Source List | **吸收降维** | **一期** | 保留“新品准入推ERP共用`SP`编码 + 存量`SP`增绑供货关系（MOQ/交期/含税协议价）+ 双前置拦截”；砍掉Scheduling Agreement与配额算法 |
| 采购订单双端协同 | Extended Classic单源主控 + CSC-7582 OC偏离审批 | **吸收重构** | **一期** | 一期采用SRM单源建单→PC/独立H5端24小时限时确认（不默认同意）→确认后幂等推ERP固化快照；支持未上线供应商采购规范代录留痕 |
| ERP建单反向推送协同 | Central Procurement / S/4HANA PO推Business Network | **延后纳入** | **二期** | 二期补充“ERP基于补货计划生成PO反向推SRM协同确认”，避免一期双边建单同步冲突 |
| ASN、通用容器码与预约 | CSC-7867 HU/SSCC + Logistics DAS | **吸收降维** | **一期** | 降维为跨仓通用标准外箱码（随ASN进ERP`CGSHTZ`兼容各仓扫码）+ SRM轻量化自营仓月台预约审批/三方仓ETA报备/直送代工厂签收；严禁超量，零收释放额度 |
| 采退协同与状态同步 | 122 / 161 Returns Collaboration | **吸收对齐** | **一期** | 承接ERP发起的`CGTH`→`CTFHTZ`→`CTCK`采退链至SRM供供应商PC/H5确认与物流跟踪，明确采退不自动恢复原PO可发额度 |
| 三单匹配、预付扣款与付款推财务 | GR-Based IV + OMR6容差 + 预付/贷项 + FI清账 | **吸收并补齐断点** | **一期** | 严格锁死ERP已审核`CGRK`/`CTCK`，线上完成扣款与预付冲抵、数电票预校验及线下打款标记生成《付款单》推金蝶核销；砍掉跨国多税制与复杂总账模块 |
| 银企直联、CA签章与核心厂进度 | Ariba Payables / eSignature / 供应链制造可视 | **延后纳入** | **二期** | 二期对接银企直联自动打款、CA电子签章、税控查验接口，以及面向3家战略参股核心代工厂的关键生产与备料看板 |
| 质量检验与异常闭环 | Quality Inspection / Quality Notification（4-Way Match第4单） | **远期规划** | **远期** | 一期仅在新品准入时由产品品质核验样品规格；IQC来料质检单、驻厂抽检、8D整改闭环与SN全链路追溯统一归入远期 |
| 寻源询报价与周期绩效 | Ariba Sourcing (RFQ) + SLP Performance | **远期规划** | **远期** | 在线RFQ比价核价、阶梯调价协同及基于OTD/良率的周期自动绩效升降级归入远期；一期由人工在供货目录维护协议价 |
| 公开招投标、MRO商城与委外耗料核销 | eTendering / Guided Buying商城 / Subcontracting BOM核销 | **明确砍掉不做** | **不做** | 与强盛3C精品代工直采及“不纳管零碎BOM辅料、不介入加工厂内部用料核销、不替代金蝶总账”的系统边界直接冲突，永久不纳入SRM建设范围 |

---

## 参考依据（SAP公开官方来源）

1. SAP Note 2881788（SAP Business Suite 7 / SAP SRM 7.0主流维护与扩展维护生命周期策略）
2. SAP Help Portal：[Overview of Self-Service Procurement (Extended Classic)](https://help.sap.com/docs/SAP_SUPPLIER_RELATIONSHIP_MANAGEMENT/eea9c52f5bf941ee81da97dc9edc241b/85f3cde0ac3640c0a37c49ffbeef6565.html)
3. SAP Help Portal：[CSC-7582: Order confirmation deviation approval for quantity, delivery date, and price](https://help.sap.com/docs/ariba/ariba-network-q4-2019-release-guide/csc-7582-order-confirmation-deviation-approval-for-quantity-delivery-date-and-price)
4. SAP Help Portal：[CSC-7867: Advanced packaging with handling units](https://help.sap.com/docs/ariba/ariba-network-q2-2019-release-guide/csc-7867-advanced-packaging-with-handling-units)
5. SAP Help Portal：[Tolerance (MM-IV / OMR6容差键定义)](https://help.sap.com/docs/SUPPORT_CONTENT/spmm/3362167829.html)
6. SAP Help Portal：[Advance Payment（SAP Integration Suite, Managed Gateway预付款与ERP清账限制）](https://help.sap.com/docs/sisgw/sap-ariba-cloud-integration-gateway-overview-guide/advance-payment-9a004849b03444eca4f28870de47696b)
7. SAP Help Portal：[SAP Business Network for Supply Chain（质量协同、委外、寄售与122/161退货协同）](https://help.sap.com/docs/sisgw/sap-ariba-cloud-integration-gateway-overview-guide/sap-ariba-supply-chain-collaboration)
8. SAP Help Portal：SAP Note 2268069（S/4HANA Simplified Sourcing货源确定变更）与SAP Business Network for Logistics（Dock Appointment Scheduling）公开文档索引
