export function parks(extract) {
  const names = {ACAD:'Acadia', YELL:'Yellowstone', ZION:'Zion', JOTR:'Joshua Tree', EVER:'Everglades'};
  return {
    id:'parks', title:'National parks', icon:'mountains', real:true,
    question:['Which park leads','when summer arrives?'],
    context:'Five US national parks', period:'2025', unit:'Recreation visits', singular:'park',
    labels:'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
    presets:[['Full year',0,11],['Jun – Aug',5,7],['Sep – Nov',8,10]],
    palette:['#78c5ff','#70f3dc','#e0ff65','#ffaf71','#c19afe'],
    series:Object.entries(names).map(([code,name]) => ({name,values:extract.values[code]})),
    prompt:'Select Jun – Aug to see who leads in summer.',
    method:'Monthly recreation visits to five selected parks, not a nationwide ranking or a count of unique people. Sum the reported months for each park. Counting methods differ; some visits are estimated. A high count alone does not establish crowding.',
    origin:'Pamela Ziesler · National Park Service, Visitor Use Statistics Data Package, 2025. DOI 10.57830/2317666 · CC0 1.0. Retrieved 24 December 2026. Main_Data.csv: TRV, 2025, ACAD / YELL / ZION / JOTR / EVER. Each month has one observation per park.',
    links:[['NPS data package','https://irma.nps.gov/DataStore/Reference/Profile/2317666'],['Counting methods','https://www.nps.gov/subjects/socialscience/visitor-use-statistics-dashboard.htm']],
    tradeoff:'A sorted bar chart answers who had the most visits. The ribbons also show how the short northern summer overlaps with the quieter season in the desert. Use the zero baseline to compare one park across months.'
  };
}