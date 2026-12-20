import type { Part } from './body'
const os = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/'
const hg='https://histologyguide.com/'
export const sources: Record<string, string> = {
  plexus:'https://pmc.ncbi.nlm.nih.gov/articles/PMC11071066/',
  tooth:'https://www.ncbi.nlm.nih.gov/books/NBK572055/',
  bile:'https://pubmed.ncbi.nlm.nih.gov/19735739/',
  ependyma:hg+'slidebox/06-nervous-tissue.html',
  pituitary:hg+'EM-view/RD-213-pituitary/13-photo-1.html',
  pineal:hg+'figureview/fig-006-endocrine-glands/13-figure-1.html',
  pancreatic:hg+'EM-atlas/12-exocrine-glands.html',
  cervix:hg+'slideview/MHS-207-cervix/18-slide-1.html',
  hair:hg+'slideview/MH-087b-scalp/11-slide-1.html',
  oil:hg+'EM-view/EM-373-sebaceous-gland/12-photo-1.html',
  melanin:hg+'slideview/MHS-236-thin-skin/11-slide-1.html',
  touch:'https://www.ncbi.nlm.nih.gov/mesh/D018862',
  cornea:hg+'slideview/MHS-227a-eye/02-slide-2.html',
  fat:hg+'slidebox/03-connective-tissue.html',
  bone:hg+'EM-view/EM-218-osteocyte/05-photo-1.html',
  cartilage:hg+'slideview/VH-040-ear/05-slide-1.html',
  tendon:hg+'slideview/MH-029a-tendon/03-slide-1.html',
  cortex:hg+'slideview/MHS-284-brain/06-slide-1.html',
  glia:hg+'slidebox/06-nervous-tissue.html',
  bladder:hg+'slideview/MHS-214-bladder/02-slide-1.html',
  beta:hg+'slideview/MH-133-pancreas/13-slide-1.html',
  gastric:hg+'EM-view/EM-025-parietal-cell/14-photo-1.html',
  immune:hg+'slidebox/10-lymphoid-system.html',
  adrenal:hg+'EM-atlas/13-endocrine-glands.html',
  squamous:hg+'slidebox/02-epithelium.html',
  skin: 'https://histologyguide.com/slidebox/11-skin.html',
  gland: os + '5-2-accessory-structures-of-the-skin',
  muscle: os + '10-3-muscle-fiber-contraction-and-relaxation',
  heart: os + '10-7-cardiac-muscle-tissue',
  air: os + '22-1-organs-and-structures-of-the-respiratory-system',
  gas: os + '22-4-gas-exchange',
  kidney: os + '25-5-physiology-of-urine-formation',
  tubule:
    'https://openstax.org/books/anatomy-and-physiology/pages/25-4-microscopic-anatomy-of-the-kidney',
  liver: os + '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder',
  gut: 'https://histologyguide.com/slidebox/14-gastrointestinal-tract.html',
  nerve: os + '12-4-the-action-potential',
  vessel: os + '20-1-structure-and-function-of-blood-vessels',
  blood: os + '18-3-erythrocytes',
  ovary: os + '27-2-anatomy-and-physiology-of-the-ovarian-reproductive-system',
  testis:
    'https://openstax.org/books/anatomy-and-physiology/pages/27-1-anatomy-and-physiology-of-the-male-reproductive-system',
  egg: 'https://openstax.org/books/anatomy-and-physiology/pages/28-1-fertilization',
  organelle: os + '3-2-the-cytoplasm-and-cellular-organelles',
}
export type Study = {
  id: string
  at: string
  tissue: string
  cell: string
  fn: string
  detail: string
  steps: string[]
  org: string
  ref: string
  seconds: number
}
function study(
  id: string,
  at: string,
  tissue: string,
  cell: string,
  fn: string,
  detail: string,
  steps: string,
  org: string,
  ref: string,
  seconds = 6,
): Study {
  return { id, at, tissue, cell, fn, detail, steps: steps.split('|'), org, ref, seconds }
}
export const samples = [
  study(
    'skin',
    'Left forearm',
    'Thin epidermis',
    'Keratinocyte',
    'Barrier renewal',
    'Basal cells divide. Their descendants move toward the surface, accumulate keratin and lose their nuclei as they form a protective outer layer. A follicle extends into the dermis.',
    'Basal division|Maturation|Surface shedding',
    'Nucleus',
    'skin',
    15,
  ),
  study(
    'thick',
    'Left palm',
    'Thick epidermis',
    'Keratinocyte',
    'Cornification',
    'Palm and sole skin lack follicles. A thick outer layer of flattened cells resists friction. Sweat ducts cross this layer.',
    'Basal division|Differentiation|Cornified layer',
    'Nucleus',
    'skin',
    15,
  ),
  study(
    'sweat',
    'Left palm',
    'Eccrine gland',
    'Secretory clear cell',
    'Sweat secretion',
    'Secretory cells move ions into the coil lumen. Water follows. The duct reabsorbs some salt before sweat reaches the surface.',
    'Fluid secretion|Duct transit|Surface evaporation',
    'Mitochondrion',
    'gland',
  ),
  study(
    'fibro',
    'Left forearm',
    'Dermis',
    'Fibroblast',
    'Collagen production',
    'Fibroblasts synthesise collagen precursors in the rough endoplasmic reticulum. Secreted molecules assemble into fibres outside the cell.',
    'Synthesis|Vesicle transport|Matrix assembly',
    'Rough ER',
    'skin',
    10,
  ),
  study(
    'muscle',
    'FMA38487',
    'Skeletal muscle',
    'Skeletal muscle fibre',
    'Sarcomere shortening',
    'A motor signal triggers an action potential. Calcium released from the sarcoplasmic reticulum enables cross-bridge cycling. ATP powers cycling and calcium reuptake.',
    'Motor end plate|Calcium release|Filament sliding|Relaxation',
    'Sarcoplasmic reticulum',
    'muscle',
    3,
  ),
  study(
    'cardiac',
    'FMA7274',
    'Myocardium',
    'Cardiomyocyte',
    'Cardiac contraction',
    'Intercalated discs couple adjacent cells. Electrical excitation raises calcium inside the cell, allowing contractile filaments to slide. Calcium removal permits relaxation.',
    'Excitation|Contraction|Relaxation|Filling',
    'Mitochondrion',
    'heart',
    5 / 6,
  ),
  study(
    'airway',
    'FMA7394',
    'Airway lining',
    'Ciliated epithelial cell',
    'Mucus transport',
    'Coordinated cilia move mucus and trapped particles toward the throat. The gas-exchanging surfaces deeper in the lung have a different lining.',
    'Cilia bend|Power stroke|Recovery',
    'Motile cilium',
    'air',
  ),
  study(
    'gas',
    'FMA7370',
    'Alveolar barrier',
    'Type I pneumocyte',
    'Gas diffusion',
    'A thin alveolar lining and capillary endothelium separate air from blood. Oxygen diffuses into blood and carbon dioxide diffuses toward the air along partial-pressure gradients.',
    'Air enters|Gas exchange|Air exits',
    'Nucleus',
    'gas',
    5,
  ),
  study(
    'surf',
    'FMA7370',
    'Alveolar lining',
    'Type II pneumocyte',
    'Surfactant release',
    'Lamellar bodies release surfactant onto the air–liquid interface. This lowers surface tension and helps keep alveoli open.',
    'Storage|Exocytosis|Film spreads',
    'Lamellar body',
    'air',
    8,
  ),
  study(
    'podocyte',
    'FMA7205',
    'Glomerulus',
    'Podocyte',
    'Glomerular filtration',
    'Water and small solutes cross fenestrated endothelium, a basement membrane and slits between foot processes. Blood cells and most large proteins stay in the capillary.',
    'Capillary flow|Barrier crossing|Filtrate collects',
    'Nucleus',
    'kidney',
  ),
  study(
    'tubule',
    'FMA7205',
    'Proximal tubule',
    'Proximal tubular cell',
    'Solute reabsorption',
    'The brush border increases surface area. Sodium gradients support solute uptake from tubular fluid. Solutes and water move toward the interstitium and peritubular blood.',
    'Brush border|Cell transport|Return to blood',
    'Mitochondrion',
    'tubule',
  ),
  study(
    'liver',
    'FMA7197',
    'Hepatic lobule',
    'Hepatocyte',
    'Bile secretion',
    'Blood travels through sinusoids toward a central vein. Hepatocytes process nutrients and secrete bile into canaliculi that drain in the opposite direction toward bile ducts.',
    'Sinusoidal flow|Cell processing|Bile drainage',
    'Mitochondrion',
    'liver',
  ),
  study(
    'gut',
    'FMA7207',
    'Intestinal villus',
    'Enterocyte',
    'Nutrient absorption',
    'Villi and microvilli increase surface area. Transporters move glucose across the epithelium and into the tissue supplying blood capillaries.',
    'Luminal glucose|Brush border uptake|Capillary transport',
    'Mitochondrion',
    'gut',
  ),
  study(
    'goblet',
    'FMA7207',
    'Villus epithelium',
    'Goblet cell',
    'Mucin secretion',
    'Goblet cells package mucins into granules. Release at the luminal surface produces a hydrated mucus layer that protects the epithelium.',
    'Granules form|Exocytosis|Mucus hydrates',
    'Golgi apparatus',
    'gut',
  ),
  study(
    'nerve',
    'left-median',
    'Myelinated axon',
    'Peripheral neuron',
    'Saltatory conduction',
    'Schwann cells wrap sections of the axon in myelin. Local currents spread under the insulation. Action potentials regenerate at nodes of Ranvier.',
    'Depolarisation|Local current|Next node fires',
    'Mitochondrion',
    'nerve',
    3,
  ),
  study(
    'capillary',
    'FMA14753',
    'Downstream capillary bed',
    'Endothelial cell',
    'Capillary exchange',
    'A thin endothelial lining separates blood from interstitial fluid. Small molecules can move across this barrier. The sample is downstream of the selected artery.',
    'Blood flow|Diffusion|Tissue exchange',
    'Nucleus',
    'vessel',
  ),
  study(
    'rbc',
    'FMA3736',
    'Circulating blood',
    'Erythrocyte',
    'Oxygen carriage',
    'Haemoglobin binds oxygen in the lungs and releases it in peripheral tissues. Mature human red blood cells have neither nuclei nor mitochondria.',
    'Oxygen carried|Oxygen released|Venous return',
    '',
    'blood',
  ),
  study(
    'cycle',
    'VH_F_body_of_uterus',
    'Endometrium',
    'Endometrial epithelial cell',
    'Menstrual cycle',
    'Ovarian hormones regulate the uterine lining. In a cycle without pregnancy, falling progesterone and oestrogen precede menstrual shedding. Phase lengths vary.',
    'Menstruation|Proliferative phase|Secretory phase',
    'Nucleus',
    'ovary',
    18,
  ),
  study(
    'ovary',
    'VH_F_left_ovary',
    'Ovarian follicle',
    'Secondary oocyte',
    'Ovulation',
    'A surge of luteinising hormone precedes release of the secondary oocyte from a mature follicle. The remaining follicular tissue forms the corpus luteum.',
    'Follicular growth|Oocyte release|Corpus luteum',
    'Mitochondrion',
    'ovary',
    12,
  ),
  study(
    'sperm',
    'FMA7212',
    'Seminiferous epithelium',
    'Spermatocyte',
    'Spermatogenesis',
    'Germ cells develop from the basal side toward the lumen with support from Sertoli cells. Meiosis produces haploid spermatids, which remodel into spermatozoa.',
    'Primary spermatocyte|Meiosis|Spermiogenesis',
    'Nucleus',
    'testis',
    15,
  ),
  study(
    'egg',
    'VH_F_ampulla_of_uterine_tube_L',
    'Tubal ampulla',
    'Secondary oocyte',
    'Fertilisation',
    'Fusion with a sperm triggers oocyte activation and completion of meiosis II. Maternal and paternal genetic material enter the first embryonic cell cycle.',
    'Approach|Membrane fusion|Pronuclei',
    'Mitochondrion',
    'egg',
    12,
  ),
  study('hair','Scalp','Hair bulb','Hair matrix cell','Hair growth',
    'At the base of a growing follicle, dividing matrix cells supply the hair shaft and inner root sheath. Cells that contribute to the shaft accumulate keratin as they move up.',
    'Cell division|Differentiation|Keratin accumulation','Nucleus','hair',14),
  study('oil','Nose','Sebaceous gland','Sebocyte','Sebum production',
    'Sebocytes fill with lipid droplets. Mature cells break down and release their contents into a duct that usually opens into a hair follicle.',
    'Lipid synthesis|Droplet growth|Release','Mitochondrion','oil',12),
  study('melanin','Left cheek','Basal epidermis','Melanocyte','Pigment transfer',
    'A melanocyte extends branches between basal keratinocytes. Melanosomes carry pigment along these branches to neighbouring cells.',
    'Pigment formation|Transport|Transfer','Nucleus','melanin',8),
  study('touch','Left finger pad','Touch receptor complex','Merkel cell','Light touch',
    'A Merkel cell in the basal epidermis sits beside a sensory nerve ending. Together they signal sustained pressure and fine surface detail.',
    'Contact|Pressure|Release','Nucleus','touch',5),
  study('cornea','Left eye','Corneal epithelium','Corneal epithelial cell','Surface protection',
    'The transparent front of the eye has several layers of epithelial cells. Cells near the tear film flatten as they mature. This route visits the cornea over the iris.',
    'Basal layer|Maturation|Surface renewal','Nucleus','cornea',12),
  study('fat','Abdomen','Subcutaneous fat','White adipocyte','Lipid storage',
    'Below the dermis, a single large lipid droplet takes up much of a white adipocyte. A thin rim of cytoplasm and a flattened nucleus sit against its edge.',
    'Uptake|Storage|Mobilisation','Nucleus','fat',12),
  study('bone','FMA24475','Bone matrix','Osteocyte','Cell communication',
    'Osteocytes sit in small spaces called lacunae in mineralised bone. Fine processes reach other cells through narrow channels called canaliculi.',
    'Mechanical load|Cell response|Neighbour signalling','Nucleus','bone',8),
  study('cartilage','FMA52780','Cartilage','Chondrocyte','Matrix upkeep',
    'Chondrocytes occupy lacunae and maintain the surrounding matrix. The flexible rim of the outer ear contains elastic cartilage. The earlobe lacks this supporting cartilage.',
    'Protein synthesis|Secretion|Matrix upkeep','Rough ER','cartilage',10),
  study('tendon','FMA264844','Dense connective tissue','Connective tissue fibroblast','Fibre maintenance',
    'Long bundles of collagen carry tension. The narrow fibroblasts between them produce and maintain the surrounding matrix.',
    'Synthesis|Secretion|Fibre organisation','Rough ER','tendon',10),
  study('cortex','FMA72662','Cerebral cortex','Pyramidal neuron','Neural integration',
    'An apical dendrite and several basal branches receive input. The neuron integrates these signals and can send an impulse along its axon.',
    'Dendritic input|Integration|Axonal signal','Nucleus','cortex',4),
  study('glia','FMA67944','Neural support tissue','Astrocyte','Local support',
    'Branched astrocytes support neurons in the central nervous system. Their processes help regulate the chemical environment around synapses.',
    'Local activity|Uptake|Redistribution','Nucleus','glia',6),
  study('endo','FMA3789','Endothelial lining','Endothelial cell','Blood interface',
    'A thin layer of connected cells lines blood vessels and covers heart valves. This interface separates flowing blood from the underlying tissue.',
    'Blood flow|Shear sensing|Local response','Nucleus','vessel',6),
  study('smooth','FMA3789','Smooth muscle layer','Smooth muscle cell','Tone control',
    'Spindle-shaped muscle cells shorten without visible striations. In a vessel wall they can change the diameter of the lumen.',
    'Activation|Shortening|Relaxation','Mitochondrion','vessel',6),
  study('bladder','FMA15900','Urothelium','Umbrella cell','Stretch and seal',
    'Umbrella cells face urine at the surface of the urinary tract. Their broad domes flatten as the lining stretches, maintaining a barrier.',
    'Relaxed fold|Stretch|Flattening','Nucleus','bladder',12),
  study('beta','FMA7198nsn','Pancreatic islet','Beta cell','Insulin release',
    'Clusters of endocrine cells form islets inside the pancreas. In a beta cell a rise in glucose can trigger insulin granules to fuse with the membrane.',
    'Glucose sensing|Granule movement|Insulin release','Mitochondrion','beta',8),
  study('gastric','FMA7148','Gastric gland','Parietal cell','Acid secretion',
    'In the body and fundus of the stomach, parietal cells secrete acid into the gland lumen. Many mitochondria supply energy for ion transport.',
    'Stimulation|Pump activity|Secretion','Mitochondrion','gastric',8),
  study('colon','FMA14543nsn','Intestinal crypt','Goblet cell','Mucus barrier',
    'Goblet cells in the glands of the large intestine release mucins. Water expands these molecules to form a protective mucus layer.',
    'Mucin packaging|Release|Hydration','Golgi apparatus','gut',9),
  study('immune','FMA7196','Lymphoid tissue','Lymphocyte','Immune surveillance',
    'A resting small lymphocyte has a large nucleus surrounded by a narrow band of cytoplasm. Different lymphocytes mature or respond to signals in lymphoid organs.',
    'Rest|Recognition|Response','Nucleus','immune',10),
  study('adrenal','FMA15630','Adrenal cortex','Cortical steroid cell','Steroid production',
    'The zona fasciculata is a layer of the adrenal cortex. Its lipid-rich cells use cholesterol to produce glucocorticoids, including cortisol.',
    'Cholesterol supply|Steroid synthesis|Release','Mitochondrion','adrenal',9),
  study('squamous','Lips','Stratified squamous lining','Squamous epithelial cell','Barrier renewal',
    'Overlapping layers resist friction. This example follows a living cell of the lining on the moist side of the lip or another stratified squamous surface.',
    'Basal renewal|Migration|Flattening','Nucleus','squamous',12),
  study('tooth','FMA57143','Dentin–pulp boundary','Odontoblast','Dentin formation',
    'Inside the tooth, odontoblasts line the edge of the pulp. Each extends a fine process into a dentinal tubule. The outer enamel contains no living cells.',
    'Matrix synthesis|Secretion|Mineralisation','Rough ER','tooth',12),
  study('bile','FMA14670','Bile duct lining','Cholangiocyte','Bile transport',
    'Cholangiocytes form the epithelial lining of the bile ducts. They modify the fluid that flows through the ducts from the liver.',
    'Fluid entry|Solute exchange|Bile flow','Nucleus','bile',9),
  study('ependymal','FMA78454','Ventricular lining','Ependymal cell','Fluid movement',
    'Ependymal cells line the brain ventricles and the central canal of the spinal cord. Their motile cilia help move cerebrospinal fluid near the lining.',
    'Forward stroke|Recovery|Local flow','Motile cilium','ependyma',5),
  study('growth','FMA13889','Anterior pituitary','Somatotroph','Growth hormone release',
    'Somatotrophs in the anterior pituitary store growth hormone in granules and release it into nearby blood vessels.',
    'Synthesis|Storage|Secretion','Golgi apparatus','pituitary',10),
  study('pineal','FMA62033','Pineal tissue','Pinealocyte','Melatonin production',
    'Pinealocytes make melatonin. Its daily rhythm helps the body coordinate sleep and wakefulness with the light–dark cycle.',
    'Daytime|Dusk|Night-time','Nucleus','pineal',18),
  study('duct','FMA10419','Pancreatic duct lining','Pancreatic duct cell','Bicarbonate secretion',
    'Duct cells secrete bicarbonate-rich fluid into the pancreatic ducts. The fluid helps neutralise acid as stomach contents enter the duodenum.',
    'Stimulation|Ion transport|Fluid secretion','Mitochondrion','pancreatic',8),
  study('cervix','VH_F_cervix','Endocervical lining','Cervical columnar cell','Mucus secretion',
    'The inner cervical canal has a mucus-secreting lining. At the transformation zone it meets the layered squamous epithelium of the outer cervix.',
    'Synthesis|Packaging|Mucus release','Golgi apparatus','cervix',9),
  study('plexus','FMA274029','Choroid plexus','Choroid plexus epithelial cell','Fluid secretion',
    'A sheet of epithelial cells surrounds capillaries in the choroid plexus. The cells transport ions and water to produce cerebrospinal fluid in the ventricles.',
    'Ion uptake|Transport|Fluid release','Mitochondrion','plexus',8),
]
export const byId = (id: string) => samples.find((s) => s.id === id)
export const organelles: Record<string, string> = {
  Nucleus:
    'The nuclear envelope encloses DNA. Pores regulate exchange with the cytoplasm. Shown here in the nucleated stage.',
  Mitochondrion: 'The folded inner membrane supports oxidative phosphorylation and ATP production.',
  'Rough ER':
    'Membrane-bound ribosomes synthesise proteins destined for secretion or insertion into membranes.',
  'Sarcoplasmic reticulum':
    'This specialised membrane network stores, releases and recaptures calcium in muscle.',
  'Motile cilium': 'Microtubules and motor proteins bend this projection using energy from ATP.',
  'Golgi apparatus': 'Stacked membranes modify and sort proteins into vesicles for transport.',
  'Lamellar body': 'This membrane-bound compartment stores layers of surfactant before release.',
}
export function links(region: string, p?: Part) {
  if (p) {
    const n = p.name.toLowerCase(), k=p.systems[0]
    if (/choroid plexus/.test(n))return ['plexus']
    if (/tooth/.test(n)) return ['tooth']
    if (/biliary tree|hepatic duct/.test(n)) return ['bile']
    if (/pancreatic duct/.test(n)) return ['duct']
    if (/pituitary/.test(n)) return ['growth']
    if (/pineal/.test(n)) return ['pineal']
    if (k==='nervous' && /aqueduct|ventricle|central canal/.test(n)) return ['ependymal']
    if (/^cervix$|internal cervical os/.test(n)) return ['cervix','squamous']
    if (/external cervical os|cervicovaginal junction/.test(n)) return ['squamous']
    if (/epididymis|seminal vesicle|prostate|urethra|lower uterine segment|cornua/.test(n)) return ['smooth']
    if (/corpus spongiosum|corpus cavernosum|clitoris|glans penis/.test(n))return ['endo','smooth']
    if (/mons pubis|scrotal sac|labium majus/.test(n))return ['skin','fibro']
    if (/labium minus|vaginal vestibule/.test(n))return ['squamous']
    if (p.id === 'FMA7274' || (/papillary muscle/.test(n) && k==='heart')) return ['cardiac','endo']
    if (k === 'heart' && /valve/.test(n)) return ['endo']
    if (k === 'heart' || k === 'vascular') return /vein|venous|cava|sinus/.test(n)
      ? ['rbc','endo','smooth'] : ['endo','rbc','smooth','capillary']
    if (/cartilage|intervertebral disk/.test(n) || p.id==='FMA52780') return ['cartilage']
    if (k==='skeletal') return ['bone']
    if (k==='joints'||/aponeurosis|tendon|ligament|linea alba/.test(n)) return ['tendon']
    if (k==='muscular'||/orbicularis/.test(n)) return ['muscle']
    if (/lung/.test(n) && k==='respiratory') return ['gas','surf']
    if (/kidney/.test(n)) return ['podocyte','tubule']
    if (/trachea|bronchus/.test(n)) return ['airway']
    if (/jejunum|duodenum|ileum/.test(n)) return ['gut','goblet']
    if (/colon|rectum|appendix/.test(n)) return ['colon','smooth']
    if (/stomach/.test(n)) return ['gastric','smooth']
    if (/taenia|deferent duct|gallbladder/.test(n)) return ['smooth']
    if (/gingiva|esophagus|labial part of mouth|vaginal canal/.test(n)) return ['squamous']
    if (/liver/.test(n) && k==='digestive') return ['liver']
    if (/sciatic nerve|median nerve/.test(n)) return ['nerve']
    if (/eyeball/.test(n)) return ['cornea']
    if (/optic nerve/.test(n)) return ['glia']
    if (k==='nervous') {
      if (/aqueduct|ventricle|foramen|central canal|fossa|choroid plexus|pineal/.test(n)) return []
      if (/gyrus|gyri|hippocampus|occipital lobe|insula|lobule/.test(n)) return ['cortex','glia']
      return ['glia']
    }
    if (/ureter|urinary bladder/.test(n)) return ['bladder','smooth']
    if (/pancreas/.test(n)) return ['beta']
    if (/adrenal gland/.test(n)) return ['adrenal']
    if (k==='lymphatic') return ['immune']
    if (/ovary/.test(n)) return ['ovary']
    if (/testis/.test(n)) return ['sperm']
    if (/ampulla of uterine/.test(n)) return ['egg']
    if (/wall of uterus|body of uterus|fundus of uterus/.test(n)) return ['cycle','smooth']
    if (/uterine tube|fallopian tube/.test(n)) return ['smooth']
    return []
  }
  if (!region || /covering/.test(region)) return []
  if (/eye$/.test(region)) return ['cornea']
  if (/ear region/.test(region)) return ['cartilage','skin','fibro']
  if (/Scalp|hair follicle/.test(region)) return ['hair','oil','skin','melanin']
  if (/finger pad/.test(region)) return ['touch','thick','sweat']
  if (/palm/.test(region)) return ['touch','thick','sweat']
  if (/sole/.test(region)) return ['sweat','thick','touch','fat']
  if (/Lips/.test(region)) return ['squamous']
  if (/cheek|Face/.test(region)) return ['melanin','skin','oil','fibro']
  if (/Nose|Back/.test(region)) return ['oil','skin','melanin','fibro']
  if (/Abdomen|Pelvis|thigh/.test(region)) return ['fat','skin','fibro','sweat']
  if (/forearm/.test(region)) return ['skin','fibro','melanin','sweat','muscle','nerve']
  if (/upper arm|Chest|knee|wrist|Neck/.test(region)) return ['fibro','skin','fat','melanin']
  if (/hand|foot/.test(region)) return ['skin','fibro','sweat']
  return ['skin','fibro','melanin','sweat']
}
// The selected feature sets the route. Coexisting cell types are reachable
// from the same neighbourhood. There is no random assignment to an organ.
export const routeFor = (region:string,p?:Part) => links(region,p)[0] || ''
export const specific: Record<string, string> = {
  FMA7205: 'Filters plasma and adjusts water, electrolyte and acid balance through nephrons.',
  FMA7204: 'Filters plasma and adjusts water, electrolyte and acid balance through nephrons.',
  FMA7274:
    'Cardiac muscle generates the pressure needed to eject blood. The motion shows a simplified contraction.',
  FMA7197: 'Processes nutrients, produces bile and synthesises many plasma proteins.',
  FMA7394: 'Conducts air toward the bronchi and clears mucus toward the throat.',
  FMA7370: 'Contains airways and alveoli that exchange gases with pulmonary capillaries.',
  FMA13295: 'During inhalation this muscle contracts and descends, increasing thoracic volume.',
  FMA15900: 'A muscular reservoir that stores urine between voids.',
  FMA9600: 'Adds glandular secretions to seminal fluid and surrounds the proximal urethra.',
  FMA14544: 'Stores stool before defecation.',
  FMA18247:
    'The expanded distal end of the corpus spongiosum contains sensory endings and the urethral opening.',
  scrotum: 'The scrotal wall encloses the testes and participates in temperature regulation.',
  clitoris: 'This external part of the clitoris is rich in sensory innervation.',
  vagina: 'A muscular canal extending from the cervix to the vestibule.',
  vestibule: 'This space between the labia minora contains the vaginal and external urethral openings.',
  VH_F_cervix: 'The lower part of the uterus connects the uterine cavity with the vagina.',
  FMA38487: 'Flexes the elbow, especially when the forearm is in a neutral position.',
  FMA38486: 'Flexes the elbow, especially when the forearm is in a neutral position.',
}
export function info(p: Part) {
  if (specific[p.id]) return specific[p.id]
  let n = p.name.toLowerCase()
  if (/biliary tree|hepatic duct/.test(n))
    return 'Part of the duct system that carries bile away from the liver.'
  if (n.includes('labium'))
    return 'Part of the external folds bordering and protecting the vestibular region.'
  if (n.includes('testis'))
    return 'Contains seminiferous tubules for sperm production and interstitial cells that secrete testosterone.'
  if (n.includes('ovary')) return 'Contains developing follicles and produces ovarian hormones.'
  if (n.includes('epididymis')) return 'Coiled duct where sperm mature and are stored before transit.'
  if (n.includes('deferent duct'))
    return 'Transports sperm from the epididymis toward the ejaculatory duct.'
  if (n.includes('ureter')) return 'Smooth muscle waves propel urine from the kidney toward the bladder.'
  if (n.includes('urethra')) return 'Conducts urine from the bladder to the external urethral opening.'
  if (n.includes('uterine tube'))
    return 'Cilia and smooth muscle movement help transport the oocyte toward the uterus.'
  if (n.includes('seminal vesicle')) return 'Produces a nutrient-rich component of seminal fluid.'
  if (n.includes('mitral valve'))
    return 'Controls flow between the left atrium and left ventricle and limits backward flow during contraction.'
  if (n.includes('tricuspid valve'))
    return 'Controls flow between the right atrium and right ventricle and limits backward flow during contraction.'
  const s = byId(links('', p)[0])
  return s && ['gut', 'gas', 'cycle', 'nerve', 'airway'].includes(s.id) ? s.detail : ''
}
