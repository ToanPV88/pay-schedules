/**
 * Tên viết tắt chính thức và tên đầy đủ quen dùng của các học khu lớn tại Mỹ (D-194).
 *
 * Người tìm kiếm tại Mỹ thường gõ tên viết tắt ("DCPS pay scale", "LAUSD salary schedule",
 * "NISD pay scale", "FCPS teacher pay") hoặc tên đầy đủ ("Denton Independent School District"),
 * trong khi NCES chỉ lưu một dạng. Khóa theo `STATE:slug` để không bao giờ nhầm giữa hai bang
 * (vd. DCPS của Washington, DC vs. Duval County, FL).
 */

/** Tên viết tắt chính thức của các học khu lớn nhất, khóa theo `STATE_CODE:slug`. */
const ACRONYMS: Record<string, string> = {
  // District of Columbia
  "DC:district-of-columbia-public-schools": "DCPS",
  // California
  "CA:los-angeles-unified": "LAUSD",
  "CA:san-diego-unified": "SDUSD",
  "CA:san-francisco-unified": "SFUSD",
  "CA:fresno-unified": "FUSD",
  "CA:long-beach-unified": "LBUSD",
  "CA:elk-grove-unified": "EGUSD",
  "CA:oakland-unified": "OUSD",
  "CA:sacramento-city-unified": "SCUSD",
  "CA:san-jose-unified": "SJUSD",
  "CA:santa-ana-unified": "SAUSD",
  "CA:capistrano-unified": "CUSD",
  "CA:corona-norco-unified": "CNUSD",
  "CA:san-bernardino-city-unified": "SBCUSD",
  "CA:san-juan-unified": "SJUSD",
  "CA:riverside-unified": "RUSD",
  "CA:poway-unified": "PUSD",
  // Texas
  "TX:houston-isd": "HISD",
  "TX:dallas-isd": "DISD",
  "TX:cypress-fairbanks-isd": "CFISD",
  "TX:northside-isd": "NISD",
  "TX:austin-isd": "AISD",
  "TX:fort-worth-isd": "FWISD",
  "TX:fort-bend-isd": "FBISD",
  "TX:katy-isd": "KISD",
  "TX:north-east-isd": "NEISD",
  "TX:san-antonio-isd": "SAISD",
  "TX:el-paso-isd": "EPISD",
  "TX:round-rock-isd": "RRISD",
  "TX:frisco-isd": "FISD",
  "TX:plano-isd": "PISD",
  "TX:conroe-isd": "CISD",
  "TX:garland-isd": "GISD",
  "TX:lewisville-isd": "LISD",
  // New York
  "NY:new-york-city-public-schools": "NYCPS",
  "NY:new-york-city-geographic-district-1": "NYC DOE",
  // Illinois
  "IL:city-of-chicago-sd-299": "CPS",
  "IL:chicago-public-schools": "CPS",
  // Florida
  "FL:miami-dade": "M-DCPS",
  "FL:miami-dade-county-public-schools": "M-DCPS",
  "FL:broward": "BCPS",
  "FL:broward-county-public-schools": "BCPS",
  "FL:hillsborough": "HCPS",
  "FL:orange": "OCPS",
  "FL:palm-beach": "SDPBC",
  "FL:duval": "DCPS",
  "FL:pinellas": "PCS",
  // Nevada
  "NV:clark-county-school-district": "CCSD",
  "NV:washoe-county-school-district": "WCSD",
  // Virginia
  "VA:fairfax-county-public-schools": "FCPS",
  "VA:fairfax-co-pblc-schs": "FCPS",
  "VA:prince-william-county-public-schools": "PWCS",
  "VA:prince-william-co-pblc-schs": "PWCS",
  "VA:loudoun-county-public-schools": "LCPS",
  "VA:loudoun-co-pblc-schs": "LCPS",
  "VA:virginia-beach-city-public-schools": "VBCPS",
  "VA:virginia-beach-city-pblc-schs": "VBCPS",
  // Maryland
  "MD:montgomery-county-public-schools": "MCPS",
  "MD:prince-georges-county-public-schools": "PGCPS",
  "MD:prince-george-s-county-public-schools": "PGCPS",
  "MD:baltimore-county-public-schools": "BCPS",
  "MD:anne-arundel-county-public-schools": "AACPS",
  "MD:howard-county-public-schools": "HCPSS",
  // North Carolina
  "NC:wake-county-schools": "WCPSS",
  "NC:wake-county-public-school-system": "WCPSS",
  "NC:charlotte-mecklenburg-schools": "CMS",
  "NC:guilford-county-schools": "GCS",
  "NC:durham-public-schools": "DPS",
  // Georgia
  "GA:gwinnett-county": "GCPS",
  "GA:gwinnett-county-public-schools": "GCPS",
  "GA:cobb-county": "CCSD",
  "GA:dekalb-county": "DCSD",
  "GA:fulton-county": "FCS",
  "GA:atlanta-public-schools": "APS",
  // Washington & Oregon
  "WA:seattle-school-district-no-1": "SPS",
  "WA:seattle-public-schools": "SPS",
  "WA:lake-washington-school-district": "LWSD",
  "WA:bellevue-school-district": "BSD",
  "WA:tacoma-school-district": "TPS",
  "OR:portland-sd-1j": "PPS",
  // Colorado
  "CO:denver-county-1": "DPS",
  "CO:denver-public-schools": "DPS",
  "CO:jefferson-county-school-district-no-r-1": "Jeffco",
  "CO:cherry-creek-school-district-no-5": "CCSD",
  "CO:douglas-county-school-district-no-re-1": "DCSD",
  "CO:boulder-valley-school-district-no-re-2": "BVSD",
  // Pennsylvania & Massachusetts & Ohio & Michigan
  "PA:philadelphia-city-sd": "SDP",
  "MA:boston": "BPS",
  "MA:boston-public-schools": "BPS",
  "OH:columbus-city-school-district": "CCS",
  "OH:cleveland-municipal": "CMSD",
  "OH:cincinnati-public-schools": "CPS",
  "MI:detroit-public-schools-community-district": "DPSCD",
  // Other major metros & state-flagship districts (D-194, D-203)
  "HI:hawaii-department-of-education": "HIDOE",
  "KY:jefferson-county": "JCPS",
  "KY:fayette-county": "FCPS",
  "TN:davidson-county": "MNPS",
  "TN:metro-nashville-public-schools": "MNPS",
  "TN:shelby-county": "MSCS",
  "TN:memphis-shelby-county-schools": "MSCS",
  "TN:knox-county": "KCS",
  "TN:williamson-county": "WCS",
  "TN:hamilton-county": "HCS",
  "AZ:mesa-unified-district": "MPS",
  "AZ:tucson-unified-district": "TUSD",
  "AZ:chandler-unified-district": "CUSD",
  "AZ:gilbert-unified-district": "GPS",
  "AZ:scottsdale-unified-district": "SUSD",
  "AZ:peoria-unified-school-district": "PUSD",
  "AZ:deer-valley-unified-district": "DVUSD",
  "AZ:phoenix-union-high-school-district": "PXU",
  "NM:albuquerque-public-schools": "APS",
  "WI:milwaukee-school-district": "MPS",
  "WI:madison-metropolitan-school-district": "MMSD",
  "WI:green-bay-area-public-school-district": "GBAPS",
  "MN:minneapolis-public-school-district": "MPS",
  "MN:st-paul-public-school-district": "SPPS",
  "MN:anoka-hennepin-public-school-dist": "AHISD",
  "MN:rosemount-apple-valley-eagan": "ISD 196",
  "OK:oklahoma-city": "OKCPS",
  "OK:tulsa": "TPS",
  "OK:edmond": "EPS",
  "OK:norman": "NPS",
  "OK:broken-arrow": "BAPS",
  "OK:moore": "MPS",
  "OK:putnam-city": "PCPS",
  "MO:st-louis-city": "SLPS",
  "MO:kansas-city-33": "KCPS",
  "MO:springfield-r-xii": "SPS",
  "MO:columbia-93": "CPS",
  "MO:rockwood-r-vi": "RSD",
  "MO:parkway-c-2": "PSD",
  "AR:little-rock-school-district": "LRSD",
  "AR:bentonville-school-district": "BPS",
  "AR:springdale-school-district": "SPS",
  "AR:fayetteville-school-district": "FPS",
  "AL:mobile-county": "MCPSS",
  "AL:jefferson-county": "JEFCOED",
  "AL:huntsville-city": "HCS",
  "AL:baldwin-county": "BCBE",
  "AL:montgomery-county": "MPS",
  "AL:birmingham-city": "BCS",
  "KS:wichita": "USD 259",
  "KS:olathe": "USD 233",
  "KS:shawnee-mission-pub-sch": "SMSD",
  "KS:blue-valley": "BVSD",
  "KS:kansas-city": "KCKPS",
  "IN:indianapolis-public-schools": "IPS",
  "IN:fort-wayne-community-schools": "FWCS",
  "IN:hamilton-southeastern-schools": "HSE",
  "IN:carmel-clay-schools": "CCS",
  "IN:evansville-vanderburgh-school-corp": "EVSC",
  "IA:des-moines-independent-comm-school-district": "DMPS",
  "IA:cedar-rapids-comm-school-district": "CRCSD",
  "IA:iowa-city-comm-school-district": "ICCSD",
  "IA:ankeny-comm-school-district": "ACSD",
  "IA:waukee-comm-school-district": "WCSD",
  "CT:new-haven-school-district": "NHPS",
  "CT:hartford-school-district": "HPS",
  "CT:bridgeport-school-district": "BPS",
  "CT:stamford-school-district": "SPS",
  "CT:waterbury-school-district": "WPS",
  "SC:greenville-01": "GCS",
  "SC:charleston-01": "CCSD",
  "SC:horry-01": "HCS",
  "SC:richland-02": "RSD2",
  "SC:berkeley-01": "BCSD",
  "WV:kanawha-county-schools": "KCS",
  "WV:berkeley-county-schools": "BCS",
  "WV:monongalia-county-schools": "MCS",
  "UT:alpine-district": "ASD",
  "UT:davis-district": "DSD",
  "UT:granite-district": "GSD",
  "UT:jordan-district": "JSD",
  "UT:salt-lake-district": "SLCSD",
  "UT:canyons-district": "CSD",
  "LA:jefferson-parish": "JPS",
  "LA:east-baton-rouge-parish": "EBRPSS",
  "LA:orleans-parish": "NOLA-PS",
  "LA:caddo-parish": "CPSB",
  "LA:st-tammany-parish": "STPPS",
  "NE:omaha-public-schools": "OPS",
  "NE:lincoln-public-schools": "LPS",
  "NE:millard-public-schools": "MPS",
  "ID:west-ada-school-district": "WASD",
  "ID:boise-independent-district": "BSD",
  "AK:anchorage-school-district": "ASD",
  "RI:providence": "PPSD",
  "DE:christina-school-district": "CSD",
  "DE:red-clay-consolidated-school-district": "RCCSD",
  "TX:klein-isd": "KISD",
  "TX:irving-isd": "IISD",
  "TX:richardson-isd": "RISD",
  "TX:spring-branch-isd": "SBISD",
  "TX:pflugerville-isd": "PfISD",
  "TX:clear-creek-isd": "CCISD",
  "TX:corpus-christi-isd": "CCISD",
  "OR:beaverton-sd-48j": "BSD",
  "OR:salem-keizer-sd-24j": "SKPS",
  "OR:hillsboro-sd-1j": "HSD",
  "OR:eugene-sd-4j": "4J",
  "WA:spokane-school-district": "SPS",
  "WA:vancouver-school-district": "VPS",
  "WA:evergreen-school-district-clark": "EPS",
  "WA:kent-school-district": "KSD",
  "WA:federal-way-school-district": "FWPS",
};

const SUFFIX_EXPANSIONS: readonly [RegExp, string][] = [
  [/\bISD$/, "Independent School District"],
  [/\bCUSD$/, "Community Unit School District"],
  [/\bUFSD$/, "Union Free School District"],
  [/\bUSD$/, "Unified School District"],
];

export interface DistrictAliases {
  /** Tên viết tắt ngắn quen dùng (vd. "DCPS", "LAUSD", "NISD"), hoặc null nếu không có. */
  acronym: string | null;
  /** Tên mở rộng đầy đủ (vd. "Denton Independent School District"), hoặc null nếu không có. */
  expandedName: string | null;
  /** Tất cả tên gọi thay thế khác với tên hiển thị chính. */
  all: string[];
}

/**
 * Tên gọi thay thế hợp lệ của học khu: tên viết tắt chính thức (nếu nằm trong danh sách kiểm chứng)
 * và dạng mở rộng của các hậu tố phổ biến (`ISD`, `USD`, `CUSD`, `UFSD`).
 */
export function districtAliases(district: {
  name: string;
  slug: string;
  state: { code: string };
}): DistrictAliases {
  const key = `${district.state.code.toUpperCase()}:${district.slug}`;
  const rawAcronym = ACRONYMS[key] ?? null;
  const acronym =
    rawAcronym && !district.name.toUpperCase().includes(rawAcronym.toUpperCase())
      ? rawAcronym
      : null;

  let expandedName: string | null = null;
  for (const [pattern, replacement] of SUFFIX_EXPANSIONS) {
    if (pattern.test(district.name)) {
      expandedName = district.name.replace(pattern, replacement);
      break;
    }
  }

  const all: string[] = [];
  if (acronym) {
    all.push(acronym);
  }
  if (expandedName && expandedName !== district.name) {
    all.push(expandedName);
  }
  return { acronym, expandedName, all };
}
