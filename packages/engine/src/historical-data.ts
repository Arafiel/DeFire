/**
 * Embedded authentic US historical annual return & inflation dataset (1928–2025, 98 years).
 *
 * Primary Sources (verified Dec 31, 2026):
 * - Equities (S&P 500 total return incl. dividends) & Bonds (US 10-Year Treasury constant maturity):
 *   Prof. Aswath Damodaran, NYU Stern School of Business ("Historical Returns on Stocks, Bonds and Bills: 1928-2025",
 *   updated Jan 5, 2026: https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html).
 * - Inflation (CPI-U Annual Average % Change):
 *   Federal Reserve Bank of Minneapolis / Bureau of Labor Statistics ("Consumer Price Index, 1913-").
 *
 * Zero network calls, zero I/O, 100% deterministic.
 */

export interface HistoricalMarketYear {
  year: number;
  /** Nominal S&P 500 total return (e.g., 0.1778 = +17.78%). */
  sp500Nominal: number;
  /** Nominal US 10-Year Treasury bond total return. */
  tBond10YrNominal: number;
  /** Annual CPI-U inflation rate (e.g., 0.080 = +8.0%). */
  cpiInflation: number;
}

type RawHistoricalTuple = readonly [year: number, sp500: number, tBond10Yr: number, cpi: number];

const RAW_US_MARKET_DATA_1928_2025: readonly RawHistoricalTuple[] = [
  // 1928–1939 (Great Depression era)
  [1928, 0.4381, 0.0084, -0.012],
  [1929, -0.083, 0.042, 0.0],
  [1930, -0.2512, 0.0454, -0.027],
  [1931, -0.4384, -0.0256, -0.089],
  [1932, -0.0864, 0.0879, -0.103],
  [1933, 0.4998, 0.0186, -0.052],
  [1934, -0.0119, 0.0796, 0.035],
  [1935, 0.4674, 0.0447, 0.026],
  [1936, 0.3194, 0.0502, 0.01],
  [1937, -0.3534, 0.0138, 0.037],
  [1938, 0.2928, 0.0421, -0.02],
  [1939, -0.011, 0.0441, -0.013],
  // 1940–1949 (WWII & post-war inflation)
  [1940, -0.1067, 0.054, 0.007],
  [1941, -0.1277, -0.0202, 0.051],
  [1942, 0.1917, 0.0229, 0.109],
  [1943, 0.2506, 0.0249, 0.06],
  [1944, 0.1903, 0.0258, 0.016],
  [1945, 0.3582, 0.038, 0.023],
  [1946, -0.0843, 0.0313, 0.085],
  [1947, 0.052, 0.0092, 0.144],
  [1948, 0.057, 0.0195, 0.077],
  [1949, 0.183, 0.0466, -0.01],
  // 1950–1959
  [1950, 0.3081, 0.0043, 0.011],
  [1951, 0.2368, -0.003, 0.079],
  [1952, 0.1815, 0.0227, 0.023],
  [1953, -0.0121, 0.0414, 0.008],
  [1954, 0.5256, 0.0329, 0.003],
  [1955, 0.326, -0.0134, -0.003],
  [1956, 0.0744, -0.0226, 0.015],
  [1957, -0.1046, 0.068, 0.033],
  [1958, 0.4372, -0.021, 0.027],
  [1959, 0.1206, -0.0265, 0.0108],
  // 1960–1969 (1966 Stagflation cohort start)
  [1960, 0.0034, 0.1164, 0.015],
  [1961, 0.2664, 0.0206, 0.011],
  [1962, -0.0881, 0.0569, 0.012],
  [1963, 0.2261, 0.0168, 0.012],
  [1964, 0.1642, 0.0373, 0.013],
  [1965, 0.124, 0.0072, 0.016],
  [1966, -0.0997, 0.0291, 0.03],
  [1967, 0.238, -0.0158, 0.028],
  [1968, 0.1081, 0.0327, 0.043],
  [1969, -0.0824, -0.0501, 0.055],
  // 1970–1979 (Stagflation decade)
  [1970, 0.0356, 0.1675, 0.058],
  [1971, 0.1422, 0.0979, 0.043],
  [1972, 0.1876, 0.0282, 0.033],
  [1973, -0.1431, 0.0366, 0.062],
  [1974, -0.259, 0.0199, 0.111],
  [1975, 0.37, 0.0361, 0.091],
  [1976, 0.2383, 0.1598, 0.057],
  [1977, -0.0698, 0.0129, 0.065],
  [1978, 0.0651, -0.0078, 0.076],
  [1979, 0.1852, 0.0067, 0.113],
  // 1980–1989
  [1980, 0.3174, -0.0299, 0.135],
  [1981, -0.047, 0.082, 0.103],
  [1982, 0.2042, 0.3281, 0.061],
  [1983, 0.2234, 0.032, 0.032],
  [1984, 0.0615, 0.1373, 0.043],
  [1985, 0.3124, 0.2571, 0.035],
  [1986, 0.1849, 0.2428, 0.019],
  [1987, 0.0581, -0.0496, 0.037],
  [1988, 0.1654, 0.0822, 0.041],
  [1989, 0.3148, 0.1769, 0.048],
  // 1990–1999
  [1990, -0.0306, 0.0624, 0.054],
  [1991, 0.3023, 0.15, 0.042],
  [1992, 0.0749, 0.0936, 0.03],
  [1993, 0.0997, 0.1421, 0.03],
  [1994, 0.0133, -0.0804, 0.026],
  [1995, 0.372, 0.2348, 0.028],
  [1996, 0.2268, 0.0143, 0.029],
  [1997, 0.331, 0.0994, 0.023],
  [1998, 0.2834, 0.1492, 0.016],
  [1999, 0.2089, -0.0825, 0.022],
  // 2000–2009 (Dot-Com + Global Financial Crisis "Lost Decade")
  [2000, -0.0903, 0.1666, 0.034],
  [2001, -0.1185, 0.0557, 0.028],
  [2002, -0.2197, 0.1512, 0.016],
  [2003, 0.2836, 0.0038, 0.023],
  [2004, 0.1074, 0.0449, 0.027],
  [2005, 0.0483, 0.0287, 0.034],
  [2006, 0.1561, 0.0196, 0.032],
  [2007, 0.0548, 0.1021, 0.029],
  [2008, -0.3655, 0.201, 0.038],
  [2009, 0.2594, -0.1112, -0.004],
  // 2010–2025 (2022 Rate+Inflation Dual Shock included)
  [2010, 0.1482, 0.0846, 0.016],
  [2011, 0.021, 0.1604, 0.032],
  [2012, 0.1589, 0.0297, 0.021],
  [2013, 0.3215, -0.091, 0.015],
  [2014, 0.1352, 0.1075, 0.016],
  [2015, 0.0138, 0.0128, 0.001],
  [2016, 0.1177, 0.0069, 0.013],
  [2017, 0.2161, 0.028, 0.021],
  [2018, -0.0423, -0.0002, 0.024],
  [2019, 0.3121, 0.0964, 0.018],
  [2020, 0.1802, 0.1133, 0.012],
  [2021, 0.2847, -0.0442, 0.047],
  [2022, -0.1804, -0.1783, 0.08],
  [2023, 0.2606, 0.0388, 0.041],
  [2024, 0.2488, -0.0164, 0.029],
  [2025, 0.1778, 0.078, 0.026],
];

export const HISTORICAL_US_MARKET_DATA: readonly HistoricalMarketYear[] =
  RAW_US_MARKET_DATA_1928_2025.map(([year, sp500Nominal, tBond10YrNominal, cpiInflation]) => ({
    year,
    sp500Nominal,
    tBond10YrNominal,
    cpiInflation,
  }));

/**
 * Exact Fisher real return conversion: (1 + r_nominal) / (1 + inflation) - 1.
 */
export function computeFisherRealReturn(nominalReturn: number, inflationRate: number): number {
  return (1 + nominalReturn) / (1 + inflationRate) - 1;
}

/**
 * Computes annual real portfolio return for a given stock/bond allocation after expense ratio.
 */
export function computeRealPortfolioReturn(
  yearData: HistoricalMarketYear,
  equityWeight: number,
  annualFeeRate = 0.0005,
): number {
  const eq = Math.max(0, Math.min(1, equityWeight));
  const nominalPortfolio =
    eq * yearData.sp500Nominal + (1 - eq) * yearData.tBond10YrNominal - annualFeeRate;
  return computeFisherRealReturn(nominalPortfolio, yearData.cpiInflation);
}
