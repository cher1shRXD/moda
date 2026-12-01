import type { Market, Quote, UniverseItem } from "./marketData.js";

// 종가에 사서 다음 거래일 시가에 파는 가상 매매 규칙들.
// 규칙을 바꾸면 version을 올린다. 이전 기록과 섞이지 않게 하기 위해서다.
// 실제 봇으로 옮길 때도 이 파일의 pick()을 그대로 쓰면 된다.

export type Features = {
  price: number;
  changeRate: number;
  // 오늘 저가~고가 중 지금 가격 위치. 1이면 고가, 0이면 저가.
  rangePosition: number | null;
  // 지금까지 거래량 ÷ 최근 20거래일 평균 거래량
  volumeRatio: number | null;
  // 최근 5거래일 수익률 (어제 종가 기준, %)
  return5d: number | null;
  tradingValue: number | null;
  // AI가 고른 경우에만 채워진다
  reason?: string;
  confidence?: number;
  // 코인: 직전 칸에서 같은 코인을 들고 넘어왔으면 매수 비용을 다시 물리지 않는다
  carriedIn?: boolean;
  // 평소 변동폭(%). 주식은 최근 20일 (고가-저가)/종가 평균, 코인은 최근 30칸 4시간 캔들 평균. AI가 익절·손절 폭을 정할 때 본다.
  volatility?: number | null;
  // AI가 정한 매도 계획. 매수가 대비 %.
  takeProfit?: number;
  stopLoss?: number;
  // 주식만: "open"이면 다음 거래일 시가에 무조건 판다, "close"면 다음 거래일 장중 익절·손절로 대응하고 못 닿으면 종가에 판다.
  exitPlan?: "open" | "close";
  // 매수 전 웹 리서치에서 이 종목에 나온 호재·악재 한 줄 (AI만)
  news?: string;
};

// 어떻게 팔았는지. take_profit/stop_loss는 AI가 정한 가격에 닿은 것, open/close는 시가·종가 매도, slot은 코인 다음 칸 시작.
export type ExitReason = "take_profit" | "stop_loss" | "open" | "close" | "slot";

export type Candidate = {
  item: UniverseItem;
  quote: Quote;
  features: Features;
};

export type Strategy = {
  id: string;
  version: number;
  market: Market;
  label: string;
  description: string;
  // 종목당 가상 매수 금액 (KR은 원, US는 달러)
  notional: number;
  groups: UniverseItem["group"][];
  pick: (candidates: Candidate[]) => Candidate[];
  // AI가 고르는 전략. pick()은 쓰지 않고 aiTrader가 따로 고른다.
  isAi?: boolean;
};

const byDesc = <T>(pick: (item: T) => number) => (a: T, b: T) => pick(b) - pick(a);

function strongClose(limit: number) {
  return (candidates: Candidate[]) => candidates
    .filter(({ features }) =>
      features.changeRate > 0 &&
      (features.rangePosition ?? 0) >= 0.8 &&
      (features.volumeRatio ?? 0) >= 1.2
    )
    .sort(byDesc(({ features }) => features.volumeRatio ?? 0))
    .slice(0, limit);
}

function rebound(limit: number, minDrop: number) {
  return (candidates: Candidate[]) => candidates
    .filter(({ features }) => features.changeRate <= -minDrop && (features.rangePosition ?? 0) >= 0.5)
    .sort((a, b) => a.features.changeRate - b.features.changeRate)
    .slice(0, limit);
}

// 리서치에서 나온 서로 반대되는 두 가설. 어느 쪽이 맞는지 데이터로 가린다.
// 1) 장 막판 추세는 다음날 시가에 되돌린다 → 약하게 마감한 대량 거래 종목을 산다.
function weakCloseReversal(limit: number, maxChange: number) {
  return (candidates: Candidate[]) => candidates
    .filter(({ features }) =>
      features.changeRate <= maxChange &&
      (features.rangePosition ?? 1) <= 0.25 &&
      (features.volumeRatio ?? 0) >= 1.5
    )
    .sort((a, b) => a.features.changeRate - b.features.changeRate)
    .slice(0, limit);
}

// 2) 거래량을 동반한 강한 상승은 하룻밤 이어진다(모멘텀은 밤에 번다) → 과열 아닌 강세 종목을 산다.
function volumeMomentum(limit: number, minChange: number, maxChange: number) {
  return (candidates: Candidate[]) => candidates
    .filter(({ features }) =>
      features.changeRate >= minChange &&
      features.changeRate <= maxChange &&
      (features.rangePosition ?? 0) >= 0.8 &&
      (features.volumeRatio ?? 0) >= 1.5 &&
      (features.return5d ?? -1) > 0 &&
      (features.return5d ?? 0) < 60
    )
    .sort(byDesc(({ features }) => features.volumeRatio ?? 0))
    .slice(0, limit);
}

// 코인 규칙. 코인에서는 changeRate=직전 4시간 수익률, return5d=24시간 수익률, rangePosition=24시간 고저 위치.
const btcOf = (candidates: Candidate[]) => candidates.find(({ item }) => item.code === "KRW-BTC")?.features;
const topByValue = (candidates: Candidate[], count: number) =>
  new Set([...candidates].sort((a, b) => (b.features.tradingValue ?? 0) - (a.features.tradingValue ?? 0)).slice(0, count).map(({ item }) => item.code));
const btcCalm = (btc: Features | undefined) =>
  btc !== undefined && btc.changeRate > -1.5 && !((btc.return5d ?? 0) <= -2 && btc.changeRate < 0);

export const strategies: Strategy[] = [
  {
    id: "ai_kr",
    version: 2,
    market: "KR",
    label: "AI 트레이더",
    description: "AI가 공개 연구 지식, 자기 교훈 메모, 매매일지를 보고 종가에 최대 5개를 산다. 종목마다 익절·손절가와 매도 방식(다음날 시가 또는 장중 대응 후 종가)을 직접 정하고, 장중엔 1분마다 가격을 보고 판다. 하루가 끝나면 결과로 교훈을 고쳐 쓴다.",
    notional: 1_000_000,
    groups: ["kospi200", "etf", "surge"],
    pick: () => [],
    isAi: true
  },
  {
    id: "kr_k200_all",
    version: 1,
    market: "KR",
    label: "코스피200 전체 (기준선)",
    description: "코스피200 전 종목을 똑같이 산다. 다른 규칙이 이걸 이기는지 보는 기준.",
    notional: 1_000_000,
    groups: ["kospi200"],
    pick: (candidates) => candidates
  },
  {
    id: "kr_k200_strong_close",
    version: 1,
    market: "KR",
    label: "코스피200 강하게 마감",
    description: "오른 종목 중 15:15에 고가 근처(위 20%)이고 거래량이 평소의 1.2배 이상. 거래량 비율 상위 5개.",
    notional: 1_000_000,
    groups: ["kospi200"],
    pick: strongClose(5)
  },
  {
    id: "kr_k200_rebound",
    version: 1,
    market: "KR",
    label: "코스피200 급락 후 회복",
    description: "3% 이상 빠졌지만 15:15에 저가에서 절반 이상 회복. 많이 빠진 순 5개.",
    notional: 1_000_000,
    groups: ["kospi200"],
    pick: rebound(5, 3)
  },
  {
    id: "kr_k200_weak_close",
    version: 1,
    market: "KR",
    label: "코스피200 약하게 마감 (리서치 가설 A)",
    description: "2.5% 이상 빠지고 저가 근처(아래 25%)에서 거래량 1.5배 이상. 장 막판 매도 압력이 다음날 시가에 되돌린다는 연구 기반.",
    notional: 1_000_000,
    groups: ["kospi200"],
    pick: weakCloseReversal(5, -2.5)
  },
  {
    id: "kr_k200_volume_momentum",
    version: 1,
    market: "KR",
    label: "코스피200 거래량 동반 강세 (리서치 가설 B)",
    description: "+1.5~6% 상승, 고가 근처(위 20%), 거래량 1.5배 이상, 5일 수익률 플러스. 모멘텀 수익은 밤에 난다는 연구 기반.",
    notional: 1_000_000,
    groups: ["kospi200"],
    pick: volumeMomentum(5, 1.5, 6)
  },
  {
    id: "kr_etf_all",
    version: 1,
    market: "KR",
    label: "ETF 거래대금 상위 전체 (기준선)",
    description: "거래대금 상위 ETF를 전부 산다. 레버리지·인버스 포함. 거래세 없음.",
    notional: 1_000_000,
    groups: ["etf"],
    pick: (candidates) => candidates
  },
  {
    id: "kr_etf_strong_close",
    version: 1,
    market: "KR",
    label: "ETF 강하게 마감",
    description: "거래대금 상위 ETF 중 강하게 마감하는 3개. 레버리지 여부는 기록해서 나중에 따로 비교.",
    notional: 1_000_000,
    groups: ["etf"],
    pick: strongClose(3)
  },
  {
    id: "kr_surge",
    version: 1,
    market: "KR",
    label: "급등주 (실험)",
    description: "코스피·코스닥 +10~25% 상승, 거래대금 100억 이상. 상한가·우선주·스팩 제외. 거래대금 상위 3개, 금액은 작게.",
    notional: 300_000,
    groups: ["surge"],
    pick: (candidates) => candidates
      .filter(({ item, features }) =>
        features.changeRate >= 10 &&
        features.changeRate <= 25 &&
        (features.tradingValue ?? 0) >= 10_000_000_000 &&
        !/스팩|우$|우B$|\d우/.test(item.name)
      )
      .sort(byDesc(({ features }) => features.tradingValue ?? 0))
      .slice(0, 3)
  },
  {
    id: "ai_us",
    version: 2,
    market: "US",
    label: "AI 트레이더",
    description: "AI가 나스닥100 중에서 종가에 최대 5개를 사고, 종목마다 익절·손절가와 매도 방식을 직접 정한다. 결과를 보고 교훈을 고쳐 쓴다.",
    notional: 1_000,
    groups: ["ndx100"],
    pick: () => [],
    isAi: true
  },
  {
    id: "us_ndx_all",
    version: 1,
    market: "US",
    label: "나스닥100 전체 (기준선)",
    description: "나스닥100 전 종목을 미국 종가에 사서 다음 날 미국 시가에 판다.",
    notional: 1_000,
    groups: ["ndx100"],
    pick: (candidates) => candidates
  },
  {
    id: "us_ndx_strong_close",
    version: 1,
    market: "US",
    label: "나스닥100 강하게 마감",
    description: "마감 15분 전 고가 근처이고 거래량이 평소의 1.2배 이상. 상위 5개.",
    notional: 1_000,
    groups: ["ndx100"],
    pick: strongClose(5)
  },
  {
    id: "us_ndx_weak_close",
    version: 1,
    market: "US",
    label: "나스닥100 약하게 마감 (리서치 가설 A)",
    description: "2% 이상 빠지고 저가 근처에서 거래량 1.5배 이상. 상위 5개.",
    notional: 1_000,
    groups: ["ndx100"],
    pick: weakCloseReversal(5, -2)
  },
  {
    id: "us_ndx_volume_momentum",
    version: 1,
    market: "US",
    label: "나스닥100 거래량 동반 강세 (리서치 가설 B)",
    description: "+1~5% 상승, 고가 근처, 거래량 1.5배 이상, 5일 수익률 플러스. 상위 5개.",
    notional: 1_000,
    groups: ["ndx100"],
    pick: volumeMomentum(5, 1, 5)
  },
  {
    id: "us_ndx_rebound",
    version: 1,
    market: "US",
    label: "나스닥100 급락 후 회복",
    description: "3% 이상 빠졌지만 저가에서 절반 이상 회복. 상위 5개.",
    notional: 1_000,
    groups: ["ndx100"],
    pick: rebound(5, 3)
  },
  {
    id: "ai_crypto",
    version: 2,
    market: "CRYPTO",
    label: "AI 트레이더",
    description: "AI가 업비트 상위 코인 중 4시간마다 최대 3개를 고르고 코인마다 익절·손절가를 정한다. 1분마다 가격을 보고 닿으면 바로 팔고, 아니면 다음 칸 시작에 판다. 하루 한 번 결과로 교훈을 고쳐 쓴다.",
    notional: 1_000_000,
    groups: ["crypto"],
    pick: () => [],
    isAi: true
  },
  {
    id: "crypto_all",
    version: 1,
    market: "CRYPTO",
    label: "상위 30개 전체 (기준선)",
    description: "거래대금 상위 30개 코인을 4시간마다 똑같이 산다.",
    notional: 1_000_000,
    groups: ["crypto"],
    pick: (candidates) => candidates
  },
  {
    id: "crypto_btc",
    version: 1,
    market: "CRYPTO",
    label: "비트코인만 (기준선)",
    description: "비트코인만 계속 들고 있는 것과 같다. 다른 규칙이 이걸 이기는지 본다.",
    notional: 1_000_000,
    groups: ["crypto"],
    pick: (candidates) => candidates.filter(({ item }) => item.code === "KRW-BTC")
  },
  {
    id: "crypto_momentum",
    version: 1,
    market: "CRYPTO",
    label: "대형 코인 모멘텀 (리서치 가설)",
    description: "BTC가 안정적일 때, 상위 10개 중 4시간 +0.5~4%, 24시간 +2~15%, 고저위치 0.6~0.9, 거래량 1.2~3배, BTC보다 강한 코인 최대 3개. 과열(거래량 5배·4시간 +6%·24시간 +20% 초과) 제외.",
    notional: 1_000_000,
    groups: ["crypto"],
    pick: (candidates) => {
      const btc = btcOf(candidates);
      if (!btcCalm(btc)) return [];
      const top10 = topByValue(candidates, 10);
      return candidates
        .filter(({ item, features: f }) =>
          top10.has(item.code) &&
          f.changeRate >= 0.5 && f.changeRate <= 4 &&
          (f.return5d ?? 0) >= 2 && (f.return5d ?? 0) <= 15 &&
          (f.rangePosition ?? 0) >= 0.6 && (f.rangePosition ?? 1) <= 0.9 &&
          (f.volumeRatio ?? 0) >= 1.2 && (f.volumeRatio ?? 99) <= 3 &&
          f.changeRate > (btc?.changeRate ?? 0)
        )
        .sort((a, b) =>
          (b.features.changeRate - (btc?.changeRate ?? 0)) * Math.min(b.features.volumeRatio ?? 1, 3) -
          (a.features.changeRate - (btc?.changeRate ?? 0)) * Math.min(a.features.volumeRatio ?? 1, 3)
        )
        .slice(0, 3);
    }
  },
  {
    id: "crypto_reversal",
    version: 1,
    market: "CRYPTO",
    label: "개별 급락 반등 (리서치 가설)",
    description: "BTC는 잠잠한데(4시간 -1% 초과) 혼자 4시간 -3% 이상 빠지고 저가 근처에서 거래량 1.5배 이상인 상위 10개 코인 최대 2개.",
    notional: 1_000_000,
    groups: ["crypto"],
    pick: (candidates) => {
      const btc = btcOf(candidates);
      if (!btc || btc.changeRate <= -1) return [];
      const top10 = topByValue(candidates, 10);
      return candidates
        .filter(({ item, features: f }) =>
          top10.has(item.code) && item.code !== "KRW-BTC" &&
          f.changeRate <= -3 && (f.rangePosition ?? 1) <= 0.3 && (f.volumeRatio ?? 0) >= 1.5
        )
        .sort((a, b) => a.features.changeRate - b.features.changeRate)
        .slice(0, 2);
    }
  }
];

// 매수·매도 한쪽당 비용(비율). 실제와 다를 수 있으니 보수적으로 잡는다.
export type CostModel = { buy: number; sell: number };

export function costModel(item: UniverseItem): CostModel {
  if (item.market === "CRYPTO") {
    // 업비트 원화마켓 수수료 0.05% + 슬리피지 0.05%
    return { buy: 0.001, sell: 0.001 };
  }
  const commission = item.market === "KR" ? 0.00015 : 0.001;
  const slippage = 0.0005;
  // 국내 주식은 팔 때 거래세(농특세 포함). ETF는 없음.
  const sellTax = item.market === "KR" && item.group !== "etf" ? 0.002 : 0;
  return { buy: commission + slippage, sell: commission + slippage + sellTax };
}
