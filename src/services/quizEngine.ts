import type { DifficultyLevel, MoveClassification } from '../types/chess';
import type {
  CustomQuizDeck,
  QuizAnalyzedStep,
  QuizGameState,
  QuizMode,
  QuizQuestion,
  QuizThemeId,
  QuizThemeMeta,
} from '../types/quiz';

export const QUIZ_THEMES: QuizThemeMeta[] = [
  {
    id: 'aleatorio',
    label: 'Mix Geral',
    subtitle: 'Todos os temas combinados',
    category: 'destaque',
    keywords: ['geral', 'tudo', 'aleatorio', 'misto', 'variedades', 'conhecimentos'],
  },
  {
    id: 'geografia',
    label: 'Geografia',
    subtitle: 'Capitais, rios, fusos e fronteiras',
    category: 'destaque',
    keywords: ['geografia', 'capitais', 'paises', 'mapa', 'brasil', 'rios', 'oceanos', 'montanhas'],
  },
  {
    id: 'matematica',
    label: 'Matemática',
    subtitle: 'Cálculo, lógica, geometria e desafios infinitos',
    category: 'ciencias',
    keywords: ['matematica', 'calculo', 'numeros', 'algebra', 'geometria', 'logica', 'equacoes'],
  },
  {
    id: 'musica',
    label: 'Música',
    subtitle: 'Teoria, MPB, clássica, rock e instrumentos',
    category: 'artes',
    keywords: ['musica', 'acordes', 'mpb', 'rock', 'samba', 'classica', 'instrumentos', 'som'],
  },
  {
    id: 'aviacao',
    label: 'Aviação',
    subtitle: 'Aeronaves, Santos Dumont, ICAO e voo',
    category: 'destaque',
    keywords: ['aviacao', 'aviao', 'voo', 'aeroporto', 'piloto', 'santos dumont', 'boeing', 'airbus', 'embraer'],
  },
  {
    id: 'danca',
    label: 'Dança',
    subtitle: 'Ballet, samba, tango, breaking e ritmos',
    category: 'artes',
    keywords: ['danca', 'ballet', 'samba', 'tango', 'frevo', 'flamenco', 'breaking', 'coreografia'],
  },
  {
    id: 'personagens',
    label: 'Personagens',
    subtitle: 'Cinema, literatura, animes, HQs e games',
    category: 'cultura',
    keywords: ['personagens', 'herois', 'filmes', 'anime', 'literatura', 'games', 'quadrinhos', 'disney'],
  },
  {
    id: 'historia',
    label: 'História',
    subtitle: 'Brasil, civilizações antigas e marcos',
    category: 'cultura',
    keywords: ['historia', 'brasil', 'antiguidade', 'guerras', 'imperio', 'republica', 'egito'],
  },
  {
    id: 'ciencias',
    label: 'Ciências & Espaço',
    subtitle: 'Física, química, biologia e astronomia',
    category: 'ciencias',
    keywords: ['ciencias', 'fisica', 'quimica', 'biologia', 'espaco', 'planetas', 'astronomia', 'dna'],
  },
  {
    id: 'cinema',
    label: 'Cinema & Séries',
    subtitle: 'Clássicos, diretores, Oscar e Brasil',
    category: 'artes',
    keywords: ['cinema', 'filmes', 'series', 'oscar', 'diretores', 'animacao'],
  },
  {
    id: 'esportes',
    label: 'Esportes',
    subtitle: 'Futebol, Olimpíadas, F1, tênis e xadrez',
    category: 'destaque',
    keywords: ['esportes', 'futebol', 'olimpiadas', 'f1', 'tenis', 'basquete', 'copa', 'xadrez'],
  },
  {
    id: 'gastronomia',
    label: 'Gastronomia',
    subtitle: 'Culinária mundial, pratos típicos e café',
    category: 'cultura',
    keywords: ['gastronomia', 'comida', 'culinaria', 'cafe', 'queijo', 'chocolate', 'brasil'],
  },
  {
    id: 'tecnologia',
    label: 'Tecnologia & Games',
    subtitle: 'Computação, internet, código e consoles',
    category: 'ciencias',
    keywords: ['tecnologia', 'computacao', 'games', 'internet', 'programacao', 'turing', 'consoles'],
  },
  {
    id: 'mitologia',
    label: 'Mitologia & Folclore',
    subtitle: 'Grega, nórdica, egípcia e lendas brasileiras',
    category: 'cultura',
    keywords: ['mitologia', 'deuses', 'grega', 'nordica', 'egipcia', 'folclore', 'lendas'],
  },
  {
    id: 'literatura',
    label: 'Literatura & Arte',
    subtitle: 'Escritores, pinturas, arquitetura e escolas',
    category: 'artes',
    keywords: ['literatura', 'arte', 'livros', 'pintura', 'arquitetura', 'machado', 'van gogh'],
  },
  {
    id: 'natureza',
    label: 'Natureza & Animais',
    subtitle: 'Biomas, fauna marinha, botânica e recordes',
    category: 'ciencias',
    keywords: ['natureza', 'animais', 'biomas', 'amazonia', 'plantas', 'oceanos', 'ecologia'],
  },
];

export function normalizeTopicText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function makeQ(
  id: string,
  themeId: QuizThemeId,
  themeLabel: string,
  difficulty: DifficultyLevel,
  prompt: string,
  options: [string, string, string, string],
  correctIndex: number,
  hint: string,
  explanation: string,
  topicTags: string[]
): QuizQuestion {
  return {
    id,
    themeId,
    themeLabel,
    difficulty,
    prompt,
    options,
    correctIndex,
    hint,
    explanation,
    topicTags,
  };
}

export const CURATED_QUIZ_BANK: QuizQuestion[] = [
  // ======================== GEOGRAFIA ========================
  makeQ(
    'geo_1',
    'geografia',
    'Geografia',
    'beginner',
    'Qual é a capital da Austrália?',
    ['Sydney', 'Melbourne', 'Canberra', 'Perth'],
    2,
    'Foi uma cidade planejada para encerrar a disputa entre Sydney e Melbourne.',
    'Canberra foi inaugurada como capital australiana em 1913 como solução de compromisso entre Sydney e Melbourne.',
    ['capitais', 'oceania', 'australia', 'cidades']
  ),
  makeQ(
    'geo_2',
    'geografia',
    'Geografia',
    'beginner',
    'Qual é o maior estado do Brasil em extensão territorial?',
    ['Pará', 'Mato Grosso', 'Amazonas', 'Bahia'],
    2,
    'Fica no coração da Região Norte e abriga a maior parte da Floresta Amazônica brasileira.',
    'O Amazonas possui cerca de 1,55 milhão de km², sendo o maior estado brasileiro em área territorial.',
    ['brasil', 'estados', 'norte', 'amazonas']
  ),
  makeQ(
    'geo_3',
    'geografia',
    'Geografia',
    'intermediate',
    'Qual país europeu é cortado pelo rio Danúbio e tem Budapeste como capital?',
    ['Áustria', 'Hungria', 'Eslováquia', 'Croácia'],
    1,
    'A cidade nasceu da união histórica de Buda e Peste às margens do Danúbio.',
    'Budapeste é a capital da Hungria, formada pela união de Buda (margem oeste) e Peste (margem leste) em 1873.',
    ['europa', 'capitais', 'rios', 'hungria']
  ),
  makeQ(
    'geo_4',
    'geografia',
    'Geografia',
    'intermediate',
    'Qual estreito separa a África da Europa entre o Marrocos e a Espanha?',
    ['Estreito de Ormuz', 'Estreito de Bering', 'Estreito de Gibraltar', 'Estreito de Malaca'],
    2,
    'Tem apenas cerca de 14 quilômetros de largura em seu ponto mais estreito no Mediterrâneo.',
    'O Estreito de Gibraltar liga o Oceano Atlântico ao Mar Mediterrâneo, separando a Península Ibérica do norte da África.',
    ['estreitos', 'europa', 'africa', 'mares']
  ),
  makeQ(
    'geo_5',
    'geografia',
    'Geografia',
    'advanced',
    'Qual país possui o maior número de fusos horários considerando também seus territórios ultramarinos?',
    ['Rússia', 'Estados Unidos', 'França', 'Canadá'],
    2,
    'Inclui departamentos e territórios espalhados pelo Caribe, Pacífico, Índico e América do Sul.',
    'A França soma 12 fusos horários (ou 13 no verão) graças aos seus territórios ultramarinos espalhados por todos os oceanos.',
    ['fusos', 'franca', 'paises', 'territorios']
  ),
  makeQ(
    'geo_6',
    'geografia',
    'Geografia',
    'beginner',
    'Em qual continente fica o Deserto do Atacama, considerado o deserto não polar mais seco do mundo?',
    ['África', 'Ásia', 'América do Sul', 'Oceania'],
    2,
    'Estende-se principalmente pelo norte do Chile, próximo à Cordilheira dos Andes.',
    'O Deserto do Atacama está na América do Sul, sobretudo no norte do Chile, entre o Pacífico e os Andes.',
    ['desertos', 'america do sul', 'chile', 'clima']
  ),
  makeQ(
    'geo_7',
    'geografia',
    'Geografia',
    'intermediate',
    'Quais dois países da América do Sul NÃO possuem saída direta para o mar?',
    ['Bolívia e Paraguai', 'Uruguai e Bolívia', 'Paraguai e Equador', 'Bolívia e Suriname'],
    0,
    'Ambos ficam no centro-sul do continente, ligados aos oceanos apenas por hidrovias fluviais ou acordos portuários.',
    'Bolívia e Paraguai são os únicos países sem litoral oceânico na América do Sul.',
    ['america do sul', 'paises', 'fronteiras', 'litoral']
  ),
  makeQ(
    'geo_8',
    'geografia',
    'Geografia',
    'advanced',
    'Qual é a capital do Canadá?',
    ['Toronto', 'Vancouver', 'Montreal', 'Ottawa'],
    3,
    'Fica na província de Ontário, na divisa com o Quebec, e é menor que Toronto e Montreal.',
    'Ottawa foi escolhida pela Rainha Vitória em 1857 pela posição estratégica entre comunidades anglófonas e francófonas.',
    ['capitais', 'america do norte', 'canada']
  ),
  makeQ(
    'geo_9',
    'geografia',
    'Geografia',
    'master',
    'Qual mar não possui costa em nenhum país, sendo delimitado exclusivamente por correntes oceânicas no Atlântico Norte?',
    ['Mar de Aral', 'Mar dos Sargaços', 'Mar de Bering', 'Mar Tirreno'],
    1,
    'Seu nome vem de uma alga marrom flutuante abundante em suas águas calmas.',
    'O Mar dos Sargaços, no Atlântico Norte, é o único mar do mundo sem fronteiras terrestres, cercado pelo Giro do Atlântico Norte.',
    ['oceanos', 'mares', 'atlantico', 'correntes']
  ),
  makeQ(
    'geo_10',
    'geografia',
    'Geografia',
    'beginner',
    'Qual é a única cidade brasileira planejada desde o início que também é capital federal do país?',
    ['Belo Horizonte', 'Goiânia', 'Palmas', 'Brasília'],
    3,
    'Projetada por Lúcio Costa e Oscar Niemeyer no Planalto Central e inaugurada em 1960.',
    'Brasília foi inaugurada em 21 de abril de 1960 por Juscelino Kubitschek como a capital federal do Brasil.',
    ['brasil', 'capitais', 'brasilia', 'urbanismo']
  ),
  makeQ(
    'geo_11',
    'geografia',
    'Geografia',
    'master',
    'Qual país faz fronteira terrestre com o Brasil em maior extensão (mais de 3.400 km)?',
    ['Argentina', 'Bolívia', 'Peru', 'Venezuela'],
    1,
    'A fronteira passa por Rondônia, Acre, Mato Grosso e Mato Grosso do Sul.',
    'A fronteira entre Brasil e Bolívia mede cerca de 3.423 km, sendo a mais extensa fronteira terrestre brasileira.',
    ['brasil', 'fronteiras', 'bolivia', 'america do sul']
  ),

  // ======================== MÚSICA ========================
  makeQ(
    'mus_1',
    'musica',
    'Música',
    'beginner',
    'Quantos semitons formam exatamente uma oitava justa na escala cromática ocidental?',
    ['8 semitons', '10 semitons', '12 semitons', '14 semitons'],
    2,
    'São 7 notas naturais mais 5 sustenidos/bemóis antes de repetir a nota inicial.',
    'Na afinação temperada ocidental, a oitava é dividida em 12 semitons iguais (ex.: de Dó a Dó seguinte).',
    ['teoria musical', 'escalas', 'oitava', 'notas']
  ),
  makeQ(
    'mus_2',
    'musica',
    'Música',
    'beginner',
    'Qual instrumento é tradicionalmente composto por 88 teclas (52 brancas e 36 pretas)?',
    ['Cravo', 'Acordeão', 'Piano moderno', 'Órgão de tubos portátil'],
    2,
    'Sua extensão padrão vai de Lá0 a Dó8.',
    'O piano moderno padrão consolidou-se no final do século XIX com 88 teclas cobrindo pouco mais de sete oitavas.',
    ['instrumentos', 'piano', 'teclas']
  ),
  makeQ(
    'mus_3',
    'musica',
    'Música',
    'intermediate',
    'Quem compôs a música "Garota de Ipanema" em parceria com o poeta Vinicius de Moraes?',
    ['João Gilberto', 'Tom Jobim', 'Chico Buarque', 'Caetano Veloso'],
    1,
    'Ele é conhecido como o Maestro Soberano da Bossa Nova.',
    'Antônio Carlos Jobim compôs a melodia e Vinicius de Moraes escreveu a letra em 1962, tornando-se uma das canções mais gravadas da história.',
    ['mpb', 'bossa nova', 'brasil', 'tom jobim']
  ),
  makeQ(
    'mus_4',
    'musica',
    'Música',
    'intermediate',
    'Na notação musical padrão, qual nota corresponde à frequência de referência de 440 Hz?',
    ['Dó central (C4)', 'Sol acima do Dó central (G4)', 'Lá acima do Dó central (A4)', 'Mi agudo (E5)'],
    2,
    'É a nota usada pela maioria das orquestras para afinar os instrumentos antes do concerto.',
    'O Lá4 (A4) afinado em 440 Hz é o padrão internacional de referência (ISO 16) adotado desde o século XX.',
    ['afinacao', 'teoria musical', 'acustica', 'orquestra']
  ),
  makeQ(
    'mus_5',
    'musica',
    'Música',
    'beginner',
    'Quantas cordas possui um violino clássico padrão?',
    ['4 cordas', '5 cordas', '6 cordas', '8 cordas'],
    0,
    'Afinadas em quintas justas: Sol, Ré, Lá e Mi.',
    'O violino possui 4 cordas afinadas em G3, D4, A4 e E5, tocadas geralmente com arco de crina.',
    ['instrumentos', 'cordas', 'violino', 'classica']
  ),
  makeQ(
    'mus_6',
    'musica',
    'Música',
    'advanced',
    'Em teoria harmônica, quais três notas formam a tríade de Dó Maior (C)?',
    ['Dó, Mi bemol e Sol', 'Dó, Fá e Lá', 'Dó, Mi e Sol', 'Dó, Ré e Sol'],
    2,
    'É composta pela tônica, terça maior e quinta justa.',
    'A tríade maior de Dó reúne Dó (1ª), Mi (3ª maior) e Sol (5ª justa). Dó-Mib-Sol forma Dó menor.',
    ['acordes', 'harmonia', 'teoria musical', 'triade']
  ),
  makeQ(
    'mus_7',
    'musica',
    'Música',
    'intermediate',
    'Qual álbum dos Beatles traz na capa os quatro integrantes atravessando uma faixa de pedestres em Londres?',
    ['Sgt. Pepper’s Lonely Hearts Club Band', 'Revolver', 'Abbey Road', 'Let It Be'],
    2,
    'Leva o mesmo nome da rua onde ficavam os estúdios da EMI.',
    'Lançado em 1969, "Abbey Road" foi o último álbum gravado pelos Beatles e imortalizou a faixa de pedestres em frente ao estúdio.',
    ['rock', 'beatles', 'albuns', 'anos 60']
  ),
  makeQ(
    'mus_8',
    'musica',
    'Música',
    'advanced',
    'Qual compositor austríaco escreveu a "Sinfonia nº 41 (Júpiter)" e a ópera "A Flauta Mágica"?',
    ['Ludwig van Beethoven', 'Wolfgang Amadeus Mozart', 'Franz Schubert', 'Joseph Haydn'],
    1,
    'Nasceu em Salzburgo em 1756 e foi um dos maiores gênios do Classicismo.',
    'Wolfgang Amadeus Mozart compôs "A Flauta Mágica" e a Sinfonia Júpiter no apogeu de sua fase vienense.',
    ['classica', 'mozart', 'opera', 'sinfonia']
  ),
  makeQ(
    'mus_9',
    'musica',
    'Música',
    'master',
    'Qual modo gregoriano/diatônico tem a estrutura idêntica à escala menor natural, exceto pela sexta elevada (como em "So What" de Miles Davis)?',
    ['Modo Frígio', 'Modo Lídio', 'Modo Dórico', 'Modo Mixolídio'],
    2,
    'É o segundo modo da escala maior e muito usado no jazz modal, funk e rock.',
    'O modo Dórico (ex.: de Ré a Ré nas teclas brancas) possui 3ª menor e 7ª menor, mas 6ª maior característica.',
    ['jazz', 'modos', 'escalas', 'teoria musical']
  ),
  makeQ(
    'mus_10',
    'musica',
    'Música',
    'intermediate',
    'Qual gênero pernambucano, com forte influência de metais e ritmo acelerado, deu origem a canções icônicas como "Vassourinhas"?',
    ['Maracatu Rural', 'Frevo', 'Carimbó', 'Choro'],
    1,
    'É tocado nos blocos de rua do Recife e Olinda com sombrinhas coloridas.',
    'O Frevo nasceu no Recife no final do século XIX e mistura marchas, dobrados, maxixe e capoeira.',
    ['brasil', 'frevo', 'carnaval', 'pernambuco']
  ),

  // ======================== AVIAÇÃO ========================
  makeQ(
    'avi_1',
    'aviacao',
    'Aviação',
    'beginner',
    'Qual foi o nome do avião com o qual Alberto Santos Dumont realizou o histórico voo público em Paris, em 23 de outubro de 1906?',
    ['Demoiselle', '14-Bis', 'Flyer I', 'Blériot XI'],
    1,
    'Recebeu esse nome porque originalmente era acoplado a um dirigível numerado.',
    'O 14-Bis decolou por meios próprios no Campo de Bagatelle, em Paris, homologado pelo Aeroclube da França em 1906.',
    ['santos dumont', 'historia da aviacao', '14-bis', 'brasil']
  ),
  makeQ(
    'avi_2',
    'aviacao',
    'Aviação',
    'beginner',
    'No alfabeto fonético internacional da aviação (ICAO), qual palavra representa a letra "B"?',
    ['Beta', 'Brasil', 'Bravo', 'Boston'],
    2,
    'Usado na fonia entre pilotos e controle de tráfego aéreo: Alfa, _____, Charlie...',
    'No alfabeto fonético da OACI/ICAO, "B" é sempre pronunciado como "Bravo" para evitar ruídos na comunicação por rádio.',
    ['icao', 'alfabeto fonetico', 'comunicacao', 'piloto']
  ),
  makeQ(
    'avi_3',
    'aviacao',
    'Aviação',
    'intermediate',
    'Quais são as quatro forças fundamentais que atuam sobre um avião em voo nivelado?',
    ['Sustentação, Peso, Tração e Arrasto', 'Pressão, Inércia, Torque e Gravidade', 'Impulso, Atrito, Flutuação e Empuxo', 'Velocidade, Altitude, Rolagem e Guinada'],
    0,
    'Duas atuam no eixo vertical (cima/baixo) e duas no eixo longitudinal (frente/trás).',
    'Sustentação (lift) equilibra o Peso (weight), enquanto a Tração/Empuxo (thrust) vence o Arrasto aerodinâmico (drag).',
    ['aerodinamica', 'fisica do voo', 'forcas', 'asas']
  ),
  makeQ(
    'avi_4',
    'aviacao',
    'Aviação',
    'intermediate',
    'Qual fabricante brasileira é líder mundial no segmento de jatos comerciais regionais com a família E-Jets?',
    ['Helibras', 'Neiva', 'Embraer', 'Avibras'],
    2,
    'Fundada em São José dos Campos (SP) em 1969.',
    'A Embraer (Empresa Brasileira de Aeronáutica) é uma das maiores fabricantes aeronáuticas do mundo, referência em E-Jets e aviação executiva.',
    ['embraer', 'brasil', 'jatos', 'fabricantes']
  ),
  makeQ(
    'avi_5',
    'aviacao',
    'Aviação',
    'intermediate',
    'Para facilitar a localização após acidentes, de que cor são pintadas as "caixas-pretas" (gravadores de voo) das aeronaves?',
    ['Preto fosco', 'Prata metálico', 'Laranja fluorescente', 'Azul cobalto'],
    2,
    'A escolha da cor ajuda equipes de resgate a encontrá-las em terra ou no mar.',
    'Apesar do apelido "caixa-preta", os gravadores de dados (FDR) e de voz (CVR) são pintados de laranja vivo com faixas refletivas.',
    ['seguranca de voo', 'caixa preta', 'aeronaves', 'curiosidades']
  ),
  makeQ(
    'avi_6',
    'aviacao',
    'Aviação',
    'advanced',
    'Qual código ICAO identifica o Aeroporto Internacional de São Paulo / Guarulhos?',
    ['SBSP', 'SBGR', 'SBRJ', 'SBKP'],
    1,
    'Códigos ICAO brasileiros geralmente começam com "SB" seguido de duas letras ligadas ao aeroporto.',
    'SBGR é o código ICAO de Guarulhos (IATA: GRU). SBSP é Congonhas (CGH) e SBRJ é Santos Dumont (SDU).',
    ['icao', 'aeroportos', 'guarulhos', 'codigos']
  ),
  makeQ(
    'avi_7',
    'aviacao',
    'Aviação',
    'advanced',
    'O que significa voar em velocidade "Mach 1"?',
    ['Voar a exatos 1.000 nós', 'Igualar a velocidade local do som', 'Atingir 10.000 metros de altitude', 'Voar ao dobro da velocidade do vento'],
    1,
    'Recebe o nome em homenagem ao físico austríaco Ernst Mach.',
    'Número de Mach é a razão entre a velocidade da aeronave e a velocidade do som no ar naquela altitude e temperatura.',
    ['mach', 'velocidade', 'supersonico', 'fisica']
  ),
  makeQ(
    'avi_8',
    'aviacao',
    'Aviação',
    'beginner',
    'Quais superfícies móveis nas pontas das asas controlam o movimento de rolagem (inclinação lateral) do avião?',
    ['Leme de direção', 'Profundores', 'Ailerons', 'Flapes de bordo de ataque'],
    2,
    'Movem-se em sentidos opostos: quando um sobe, o outro desce.',
    'Os ailerons controlam a rolagem (roll) ao redor do eixo longitudinal; o leme controla a guinada e o profundor controla a arfagem.',
    ['controles de voo', 'aileron', 'asas', 'pilotagem']
  ),
  makeQ(
    'avi_9',
    'aviacao',
    'Aviação',
    'master',
    'No transponder aeronáutico, qual código de 4 dígitos (squawk) indica emergência geral em voo?',
    ['7500', '7600', '7700', '7000'],
    2,
    'Mnemônico clássico da aviação: "75 taken alive, 76 radio glitch, 77 going to heaven".',
    '7700 sinaliza emergência geral; 7600 indica falha de comunicação (rádio); 7500 alerta para interferência ilícita.',
    ['transponder', 'emergencia', 'squawk', 'cockpit']
  ),
  makeQ(
    'avi_10',
    'aviacao',
    'Aviação',
    'intermediate',
    'Qual jato comercial icônico de dois andares parciais ficou conhecido mundialmente como "Rainha dos Céus" (Queen of the Skies)?',
    ['Airbus A380', 'Boeing 747', 'Concorde', 'McDonnell Douglas MD-11'],
    1,
    'Seu primeiro voo aconteceu em 1969 com a característica corcova frontal.',
    'O Boeing 747 revolucionou a aviação de massa com sua fuselagem larga (wide-body) e corcova superior.',
    ['boeing', 'aeronaves', 'historia', 'jatos']
  ),

  // ======================== DANÇA ========================
  makeQ(
    'dan_1',
    'danca',
    'Dança',
    'beginner',
    'No ballet clássico, qual idioma é usado mundialmente para nomear quase todos os passos técnicos (como plié, relevé e pirouette)?',
    ['Italiano', 'Francês', 'Russo', 'Espanhol'],
    1,
    'A codificação acadêmica nasceu na corte de Luís XIV no século XVII.',
    'Embora suas raízes venham da Renascença italiana, o ballet foi sistematizado na Academia Real de Dança da França, mantendo termos em francês.',
    ['ballet', 'frances', 'classico', 'passos']
  ),
  makeQ(
    'dan_2',
    'danca',
    'Dança',
    'beginner',
    'Qual modalidade de dança urbana estreou oficialmente como esporte olímpico nos Jogos de Paris 2024?',
    ['Locking', 'Popping', 'Breaking (Breakdance)', 'Krump'],
    2,
    'Praticada por B-boys e B-girls em batalhas com power moves, freezes e footwork.',
    'O Breaking estreou nas Olimpíadas de Paris 2024 na Place de la Concorde com competições individuais masculinas e femininas.',
    ['breaking', 'olimpiadas', 'hip hop', 'urbana']
  ),
  makeQ(
    'dan_3',
    'danca',
    'Dança',
    'intermediate',
    'Na técnica do ballet, o que significa o movimento "Plié"?',
    ['Girar sobre uma perna só', 'Saltar trocando os pés no ar', 'Dobrar os joelhos mantendo a postura alinhada', 'Balançar a perna esticada para trás'],
    2,
    'É um dos primeiros exercícios feitos na barra para aquecer joelhos e tornozelos.',
    'Do francês "plié" (dobrado), é a flexão controlada dos joelhos essencial para preparar impulsos e amortecer saltos.',
    ['ballet', 'plie', 'tecnica', 'barra']
  ),
  makeQ(
    'dan_4',
    'danca',
    'Dança',
    'intermediate',
    'Em que região do mundo nasceu o Tango de salão no final do século XIX?',
    ['Andaluzia (Espanha)', 'Bacia do Rio da Prata (Argentina e Uruguai)', 'Havana (Cuba)', 'Viena (Áustria)'],
    1,
    'Surgiu nos bairros portuários de Buenos Aires e Montevidéu.',
    'O Tango nasceu na região do Rio da Prata (Buenos Aires e Montevidéu) a partir da fusão de ritmos africanos, crioulos e europeus.',
    ['tango', 'danca de salao', 'argentina', 'uruguai']
  ),
  makeQ(
    'dan_5',
    'danca',
    'Dança',
    'beginner',
    'Qual ritmo nordestino brasileiro tem como passos tradicionais o "xote", o "baião" e o "arrasta-pé" em pares abraçados?',
    ['Carimbó', 'Forró', 'Axé', 'Lundú'],
    1,
    'Popularizado nacionalmente por Luiz Gonzaga com sanfona, zabumba e triângulo.',
    'O Forró engloba estilos dançantes como xote, baião e arrasta-pé, fortemente ligados à sanfona, zabumba e triângulo.',
    ['forro', 'brasil', 'nordeste', 'salao']
  ),
  makeQ(
    'dan_6',
    'danca',
    'Dança',
    'advanced',
    'Qual coreógrafa alemã foi um dos maiores nomes da Dança-Teatro (Tanztheater), dirigindo a companhia de Wuppertal?',
    ['Martha Graham', 'Pina Bausch', 'Isadora Duncan', 'Sylvie Guillem'],
    1,
    'Sua obra inclui "A Sagração da Primavera" sobre palco coberto de terra.',
    'Pina Bausch (1940–2009) revolucionou a dança contemporânea ao unir movimento coreográfico intenso e expressão teatral.',
    ['danca contemporanea', 'pina bausch', 'teatro', 'coreografia']
  ),
  makeQ(
    'dan_7',
    'danca',
    'Dança',
    'intermediate',
    'Qual elemento físico o dançarino usa ao girar em "pirouettes" fixando os olhos rapidamente num ponto imóvel a cada volta?',
    ['Spotting (foco de cabeça)', 'Cambré', 'Arabesque', 'Pas de bourrée'],
    0,
    'Essa técnica evita tontura e mantém o eixo do giro.',
    'O "spotting" consiste em manter o olhar fixo em um ponto e virar a cabeça por último e completá-la antes do corpo durante os giros.',
    ['giros', 'spotting', 'ballet', 'tecnica']
  ),
  makeQ(
    'dan_8',
    'danca',
    'Dança',
    'advanced',
    'No Flamenco tradicional da Andaluzia, como se chama o sapateado rítmico executado pelos bailaores?',
    ['Zapateado', 'Fandango', 'Bolero', 'Sardana'],
    0,
    'Vem do termo espanhol para "sapato".',
    'O zapateado transforma os pés do bailarino em instrumento de percussão usando ponta, planta e salto do sapato.',
    ['flamenco', 'espanha', 'sapateado', 'ritmo']
  ),
  makeQ(
    'dan_9',
    'danca',
    'Dança',
    'master',
    'Qual termo no Samba de Gafieira designa o movimento em que o condutor gira ou envolve a dama com condução elegante de braços e tronco?',
    ['Gancho / Pião', 'Grand Jeté', 'Moonwalk', 'Toprock'],
    0,
    'São figuras clássicas da dança de salão carioca nascida nos antigos salões da Lapa.',
    'O Samba de Gafieira utiliza figuras como gancho, pião, puladinho e facão, unindo malandragem rítmica e técnica de salão.',
    ['samba', 'gafieira', 'brasil', 'salao']
  ),

  // ======================== PERSONAGENS ========================
  makeQ(
    'per_1',
    'personagens',
    'Personagens',
    'beginner',
    'Qual detetive literário criado por Arthur Conan Doyle mora no endereço fictício 221B Baker Street?',
    ['Hercule Poirot', 'Sherlock Holmes', 'Dupin', 'Philip Marlowe'],
    1,
    'Seu fiel companheiro é o médico Dr. John Watson.',
    'Sherlock Holmes estreou em 1887 em "Um Estudo em Vermelho", dividindo apartamento com o Dr. Watson em Londres.',
    ['literatura', 'detetive', 'sherlock', 'classicos']
  ),
  makeQ(
    'per_2',
    'personagens',
    'Personagens',
    'beginner',
    'Na obra "Dom Casmurro" de Machado de Assis, qual personagem ficou famosa pela descrição dos "olhos de ressaca"?',
    ['Iracema', 'Capitu', 'Aurélia Camargo', 'Helena'],
    1,
    'Seu nome completo na história é Capitolina.',
    'Capitu (Capitolina Pádua) é uma das personagens mais célebres da literatura brasileira, narrada pelo ciumento Bentinho.',
    ['literatura brasileira', 'machado de assis', 'capitu', 'classicos']
  ),
  makeQ(
    'per_3',
    'personagens',
    'Personagens',
    'beginner',
    'Nos quadrinhos brasileiros de Mauricio de Sousa, qual personagem anda sempre com um coelhinho azul de pelúcia chamado Sansão?',
    ['Magali', 'Mônica', 'Marina', 'Rosinha'],
    1,
    'É a "dona da rua" do bairro do Limoeiro.',
    'Mônica, inspirada na filha de Mauricio de Sousa, carrega Sansão desde suas primeiras tiras na década de 1960.',
    ['quadrinhos', 'brasil', 'turma da monica', 'animacao']
  ),
  makeQ(
    'per_4',
    'personagens',
    'Personagens',
    'intermediate',
    'Na franquia "The Legend of Zelda", qual é o nome do jovem herói de túnica verde que você controla na maioria dos jogos?',
    ['Zelda', 'Ganon', 'Link', 'Impa'],
    2,
    'Muitas pessoas confundem o nome do protagonista com o da princesa do título.',
    'Link é o protagonista jogável da série, enquanto Zelda é a princesa de Hyrule portadora da Triforce da Sabedoria.',
    ['games', 'zelda', 'nintendo', 'herois']
  ),
  makeQ(
    'per_5',
    'personagens',
    'Personagens',
    'intermediate',
    'Em "A Viagem de Chihiro" (Studio Ghibli), qual criatura mascarada silenciosa começa a seguir Chihiro e oferece ouro na casa de banhos?',
    ['Totoro', 'Sem-Rosto (Kaonashi)', 'Calcifer', 'Haku'],
    1,
    'Usa uma máscara branca oval sem expressão e fala pouco.',
    'Kaonashi (Sem-Rosto) simboliza a solidão e absorve a ganância dos funcionários da casa de banhos até encontrar paz com Zeniba.',
    ['anime', 'ghibli', 'chihiro', 'animacao']
  ),
  makeQ(
    'per_6',
    'personagens',
    'Personagens',
    'beginner',
    'Qual vilão de Star Wars disse a célebre revelação "Eu sou seu pai" em "O Império Contra-Ataca"?',
    ['Imperador Palpatine', 'Darth Maul', 'Darth Vader', 'Conde Dookan'],
    2,
    'Seu nome original antes de se voltar ao Lado Sombrio era Anakin Skywalker.',
    'Darth Vader revela a Luke Skywalker ser seu pai em Bespin, uma das reviravoltas mais marcantes do cinema.',
    ['cinema', 'star wars', 'darth vader', 'viloes']
  ),
  makeQ(
    'per_7',
    'personagens',
    'Personagens',
    'intermediate',
    'Qual menina argentina de tiras em quadrinhos, criada por Quino, adora os Beatles e detesta sopa?',
    ['Mafalda', 'Emília', 'Luluzinha', 'Coraline'],
    0,
    'Estreou em 1964 questionando a política mundial e a paz.',
    'Mafalda foi criada pelo cartunista argentino Quino e tornou-se símbolo mundial do humor crítico e filosófico.',
    ['quadrinhos', 'mafalda', 'quino', 'argentina']
  ),
  makeQ(
    'per_8',
    'personagens',
    'Personagens',
    'advanced',
    'Qual fidalgo espanhol imaginava que moinhos de vento eram gigantes em um romance clássico de 1605?',
    ['Sancho Pança', 'Dom Quixote de La Mancha', 'El Cid', 'Gulliver'],
    1,
    'Sua amada imaginária chamava-se Dulcineia del Toboso.',
    'Criado por Miguel de Cervantes, Dom Quixote cavalgava o magro cavalo Rocinante ao lado de seu escudeiro Sancho Pança.',
    ['literatura', 'dom quixote', 'cervantes', 'espanha']
  ),
  makeQ(
    'per_9',
    'personagens',
    'Personagens',
    'advanced',
    'Em "O Senhor dos Anéis", após enfrentar o Balrog em Moria, qual título Gandalf passa a usar?',
    ['Gandalf, o Azul', 'Gandalf, o Branco', 'Gandalf, o Dourado', 'Gandalf, o Sábio'],
    1,
    'Antes da queda na ponte de Khazad-dûm, ele era chamado de Gandalf, o Cinzento.',
    'Gandalf retorna fortalecido como Gandalf, o Branco, assumindo o papel que antes pertencia ao corrompido Saruman.',
    ['fantasia', 'tolkien', 'gandalf', 'cinema']
  ),
  makeQ(
    'per_10',
    'personagens',
    'Personagens',
    'master',
    'Qual personagem de Monteiro Lobato foi feita de pano pela Tia Nastácia, mas ganhou voz após engolir uma pílula falante do Doutor Caramujo?',
    ['Narizinho', 'Cuca', 'Emília', 'Dona Benta'],
    2,
    'É irreverente, faladeira e tem o apelido de "Marquesa de Rabicó".',
    'Emília, a boneca de pano do Sítio do Picapau Amarelo, começa muda até tomar a pílula falante e passa a não parar mais de falar.',
    ['brasil', 'monteiro lobato', 'emilia', 'literatura']
  ),

  // ======================== HISTÓRIA ========================
  makeQ(
    'his_1',
    'historia',
    'História',
    'beginner',
    'Em que data foi assinada a Lei Áurea, que aboliu oficialmente a escravidão no Brasil?',
    ['7 de setembro de 1822', '13 de maio de 1888', '15 de novembro de 1889', '21 de abril de 1792'],
    1,
    'Foi assinada pela Princesa Isabel no Rio de Janeiro, um ano antes da Proclamação da República.',
    'A Lei Áurea (Lei nº 3.353) foi assinada pela Princesa Regente Isabel em 13 de maio de 1888.',
    ['brasil', 'imperio', 'lei aurea', 'seculo xix']
  ),
  makeQ(
    'his_2',
    'historia',
    'História',
    'intermediate',
    'Qual civilização pré-colombiana construiu a cidadela de Machu Picchu nos Andes peruanos?',
    ['Maias', 'Astecas', 'Incas', 'Olmecas'],
    2,
    'Seu império chamava-se Tahuantinsuyu e tinha Cusco como capital.',
    'Machu Picchu foi construída pelo Império Inca no século XV sob o governo de Pachacuti.',
    ['americas', 'incas', 'peru', 'antiguidade']
  ),
  makeQ(
    'his_3',
    'historia',
    'História',
    'intermediate',
    'Qual invenção atribuída a Johannes Gutenberg por volta de 1440 acelerou a difusão de livros na Europa?',
    ['Telescópio refrator', 'Prensa de tipos móveis metálicos', 'Bússola magnética', 'Motor a vapor'],
    1,
    'Permitiu imprimir a famosa Bíblia de 42 linhas em Mogúncia.',
    'A prensa de tipos móveis de Gutenberg barateou e multiplicou a impressão de livros, impulsionando o Renascimento.',
    ['renascimento', 'gutenberg', 'invencoes', 'europa']
  ),
  makeQ(
    'his_4',
    'historia',
    'História',
    'advanced',
    'Qual evento em 1989 simbolizou o fim da divisão da Europa durante a Guerra Fria?',
    ['Assinatura do Tratado de Versalhes', 'Queda do Muro de Berlim', 'Crise dos Mísseis de Cuba', 'Conferência de Yalta'],
    1,
    'Aconteceu na noite de 9 de novembro na Alemanha.',
    'A queda do Muro de Berlim em 9 de novembro de 1989 abriu caminho para a reunificação alemã e o fim da Guerra Fria.',
    ['guerra fria', 'berlim', 'seculo xx', 'alemanha']
  ),
  makeQ(
    'his_5',
    'historia',
    'História',
    'beginner',
    'Quem comandou a frota portuguesa que chegou ao litoral do Brasil em abril de 1500?',
    ['Vasco da Gama', 'Bartolomeu Dias', 'Pedro Álvares Cabral', 'Fernão de Magalhães'],
    2,
    'A esquadra avistou primeiro o Monte Pascoal, na atual Bahia.',
    'Pedro Álvares Cabral liderava 13 embarcações quando aportou em Porto Seguro em 22 de abril de 1500.',
    ['brasil', 'grandes navegacoes', 'portugal', 'cabral']
  ),
  makeQ(
    'his_6',
    'historia',
    'História',
    'master',
    'Qual tratado de 1494 dividiu as terras recém-descobertas fora da Europa entre Portugal e Espanha por um meridiano a 370 léguas a oeste de Cabo Verde?',
    ['Tratado de Madri', 'Tratado de Tordesilhas', 'Tratado de Utrecht', 'Tratado de Badajoz'],
    1,
    'O acordo foi assinado em uma vila espanhola chamada Tordesillas.',
    'O Tratado de Tordesilhas definiu a primeira grande divisão colonial entre as coroas ibéricas em 1494.',
    ['tordesilhas', 'portugal', 'espanha', 'colonizacao']
  ),

  // ======================== CIÊNCIAS & ESPAÇO ========================
  makeQ(
    'cie_1',
    'ciencias',
    'Ciências & Espaço',
    'beginner',
    'Qual planeta do Sistema Solar é conhecido como o "Planeta Vermelho" devido ao óxido de ferro em seu solo?',
    ['Vênus', 'Marte', 'Júpiter', 'Mercúrio'],
    1,
    'Possui duas pequenas luas chamadas Fobos e Deimos.',
    'A superfície rica em óxido de ferro (ferrugem) dá a Marte sua coloração avermelhada característica.',
    ['espaco', 'planetas', 'marte', 'sistema solar']
  ),
  makeQ(
    'cie_2',
    'ciencias',
    'Ciências & Espaço',
    'beginner',
    'Na Tabela Periódica, qual elemento químico tem o símbolo "Au"?',
    ['Prata', 'Alumínio', 'Ouro', 'Argônio'],
    2,
    'O símbolo vem do latim "aurum".',
    'Au deriva do latim "aurum" (ouro). A prata é Ag ("argentum") e o alumínio é Al.',
    ['quimica', 'tabela periodica', 'elementos', 'ouro']
  ),
  makeQ(
    'cie_3',
    'ciencias',
    'Ciências & Espaço',
    'intermediate',
    'Qual organela celular é responsável pela respiração aeróbica e pela produção da maior parte do ATP (energia) nas células eucarióticas?',
    ['Ribossomo', 'Complexo de Golgi', 'Mitocôndria', 'Lisossomo'],
    2,
    'Possui DNA próprio e dupla membrana.',
    'As mitocôndrias geram ATP através do ciclo de Krebs e da fosforilação oxidativa, sendo chamadas de "usinas" da célula.',
    ['biologia', 'celula', 'mitocondria', 'energia']
  ),
  makeQ(
    'cie_4',
    'ciencias',
    'Ciências & Espaço',
    'intermediate',
    'Aproximadamente quanto tempo a luz do Sol leva para chegar à Terra?',
    ['8 segundos', '8 minutos e 20 segundos', '1 hora', '24 horas'],
    1,
    'A distância média Terra–Sol é de cerca de 150 milhões de quilômetros, e a luz viaja a ~300.000 km/s.',
    'Como 1 Unidade Astronômica equivale a ~149,6 milhões de km, a luz solar leva cerca de 499 segundos (8 min 19 s) até nós.',
    ['astronomia', 'luz', 'sol', 'fisica']
  ),
  makeQ(
    'cie_5',
    'ciencias',
    'Ciências & Espaço',
    'advanced',
    'Qual partícula subatômica possui carga elétrica positiva e define o número atômico (Z) de um elemento químico?',
    ['Elétron', 'Nêutron', 'Próton', 'Fóton'],
    2,
    'Fica no núcleo do átomo junto com os nêutrons.',
    'A quantidade de prótons no núcleo determina qual é o elemento químico na Tabela Periódica.',
    ['fisica', 'atomos', 'quimica', 'particulas']
  ),
  makeQ(
    'cie_6',
    'ciencias',
    'Ciências & Espaço',
    'master',
    'Qual é a maior lua de Saturno, única conhecida por ter atmosfera densa e lagos de hidrocarbonetos líquidos na superfície?',
    ['Europa', 'Ganimedes', 'Titã', 'Encélado'],
    2,
    'Foi visitada pela sonda Huygens em 2005.',
    'Titã possui atmosfera rica em nitrogênio e metano, com chuvas, rios e mares de metano e etano líquidos.',
    ['astronomia', 'saturno', 'luas', 'tita']
  ),

  // ======================== CINEMA & SÉRIES ========================
  makeQ(
    'cin_1',
    'cinema',
    'Cinema & Séries',
    'beginner',
    'Qual filme sul-coreano dirigido por Bong Joon-ho se tornou o primeiro longa em língua não inglesa a vencer o Oscar de Melhor Filme?',
    ['Oldboy', 'Parasita', 'Minari', 'Invasão Zumbi'],
    1,
    'Retrata a família Kim infiltrando-se na mansão dos ricos Park.',
    '"Parasita" (2019) fez história no Oscar 2020 vencendo Melhor Filme, Direção, Roteiro Original e Filme Internacional.',
    ['oscar', 'cinema', 'parasita', 'coreia']
  ),
  makeQ(
    'cin_2',
    'cinema',
    'Cinema & Séries',
    'intermediate',
    'Qual filme brasileiro dirigido por Fernando Meirelles e Kátia Lund recebeu quatro indicações ao Oscar em 2004?',
    ['Central do Brasil', 'O Auto da Compadecida', 'Cidade de Deus', 'Tropa de Elite'],
    2,
    'Baseado no romance de Paulo Lins sobre Zé Pequeno e Buscapé.',
    '"Cidade de Deus" (2002) recebeu indicações a Melhor Direção, Roteiro Adaptado, Fotografia e Montagem.',
    ['cinema brasileiro', 'cidade de deus', 'oscar', 'brasil']
  ),
  makeQ(
    'cin_3',
    'cinema',
    'Cinema & Séries',
    'intermediate',
    'Qual compositor assinou as trilhas sonoras clássicas de "Tubarão", "Star Wars", "Indiana Jones" e "Jurassic Park"?',
    ['Hans Zimmer', 'Ennio Morricone', 'John Williams', 'Howard Shore'],
    2,
    'Colaborou em quase todos os filmes de Steven Spielberg.',
    'John Williams é um dos compositores mais premiados da história do cinema, com 5 Oscars e mais de 50 indicações.',
    ['trilha sonora', 'john williams', 'hollywood', 'musica']
  ),
  makeQ(
    'cin_4',
    'cinema',
    'Cinema & Séries',
    'advanced',
    'Em "A Origem" (Inception, 2010), qual objeto Dom Cobb usa como seu totem para testar se ainda está sonhando?',
    ['Um dado viciado', 'Um pião metálico', 'Uma peça de xadrez', 'Um relógio de bolso'],
    1,
    'Se continuar girando sem cair nunca, ele está dentro de um sonho.',
    'O pequeno pião de estanho herdado de Mal gira indefinidamente no plano onírico e tomba apenas na realidade.',
    ['ficcao cientifica', 'christopher nolan', 'inception', 'filmes']
  ),
  makeQ(
    'cin_5',
    'cinema',
    'Cinema & Séries',
    'beginner',
    'Qual foi o primeiro longa-metragem da história totalmente animado por computador (CGI), lançado pela Pixar em 1995?',
    ['Vida de Inseto', 'Shrek', 'Toy Story', 'Monstros S.A.'],
    2,
    'Estrelado pelos brinquedos Woody e Buzz Lightyear.',
    '"Toy Story" (1995), dirigido por John Lasseter, marcou o início dos longas de animação 100% digitais.',
    ['animacao', 'pixar', 'toy story', 'cinema']
  ),

  // ======================== ESPORTES ========================
  makeQ(
    'esp_1',
    'esportes',
    'Esportes',
    'beginner',
    'Quantos jogadores de cada equipe entram em campo simultaneamente em uma partida oficial de futebol de campo?',
    ['9 jogadores', '10 jogadores', '11 jogadores', '12 jogadores'],
    2,
    'Incluindo o goleiro.',
    'Cada equipe joga com 11 atletas em campo (1 goleiro e 10 jogadores de linha).',
    ['futebol', 'regras', 'esportes']
  ),
  makeQ(
    'esp_2',
    'esportes',
    'Esportes',
    'intermediate',
    'Quantas medalhas de ouro olímpicas o velocista jamaicano Usain Bolt conquistou ao longo de sua carreira?',
    ['6 ouros', '8 ouros', '9 ouros', '10 ouros'],
    1,
    'Venceu os 100m, 200m e revezamento 4x100m em Pequim 2008, Londres 2012 e Rio 2016 (com uma cassação de equipe em 2008).',
    'Usain Bolt soma 8 medalhas de ouro olímpicas oficiais e mantém os recordes mundiais dos 100m (9,58s) e 200m (19,19s).',
    ['atletismo', 'olimpiadas', 'usain bolt']
  ),
  makeQ(
    'esp_3',
    'esportes',
    'Esportes',
    'intermediate',
    'Qual piloto brasileiro de Fórmula 1 conquistou seus três títulos mundiais pela equipe McLaren (1988, 1990 e 1991)?',
    ['Emerson Fittipaldi', 'Nelson Piquet', 'Ayrton Senna', 'Rubens Barrichello'],
    2,
    'Ficou lendário pelas corridas sob chuva e pelas voltas classificatórias em Mônaco e Suzuka.',
    'Ayrton Senna venceu 41 Grandes Prêmios e os três campeonatos mundiais de F1 de 1988, 1990 e 1991.',
    ['formula 1', 'ayrton senna', 'automobilismo', 'brasil']
  ),
  makeQ(
    'esp_4',
    'esportes',
    'Esportes',
    'advanced',
    'No tênis, quando o placar de um game chega a 40–40 (empate antes da vantagem), qual é o termo oficial em inglês utilizado na arbitragem?',
    ['Let', 'Deuce', 'Break', 'Fault'],
    1,
    'A partir desse ponto, um jogador precisa vencer dois pontos seguidos para fechar o game.',
    '"Deuce" vem do francês antigo "deux" (dois) e indica empate em 40–40 no game.',
    ['tenis', 'regras', 'esportes']
  ),
  makeQ(
    'esp_5',
    'esportes',
    'Esportes',
    'intermediate',
    'No xadrez competitivo internacional (FIDE), qual é o título vitalício mais alto concedido a um enxadrista?',
    ['Mestre Nacional (MN)', 'Mestre FIDE (MF)', 'Mestre Internacional (MI)', 'Grande Mestre (GM)'],
    3,
    'Exige rating de pelo menos 2500 pontos Elo e três normas em torneios fortes.',
    'Grande Mestre (GM) é a graduação suprema vitalícia da FIDE, abaixo apenas do título de Campeão Mundial.',
    ['xadrez', 'fide', 'grande mestre', 'jogos']
  ),

  // ======================== GASTRONOMIA ========================
  makeQ(
    'gas_1',
    'gastronomia',
    'Gastronomia',
    'beginner',
    'Qual ingrediente dá ao queijo Gorgonzola e ao Roquefort suas veias azuladas características?',
    ['Carvão ativado vegetal', 'Fungos nobres comestíveis (Penicillium)', 'Corante natural de mirtilo', 'Algas marinhas desidratadas'],
    1,
    'O fungo cresce em canais de ar perfurados com agulhas durante a maturação.',
    'Culturas seguras como Penicillium roqueforti desenvolvem os veios azul-esverdeados e o sabor picante dos queijos azuis.',
    ['queijos', 'fermentacao', 'culinaria']
  ),
  makeQ(
    'gas_2',
    'gastronomia',
    'Gastronomia',
    'intermediate',
    'Qual país é historicamente o maior produtor e exportador mundial de café?',
    ['Colômbia', 'Vietnã', 'Brasil', 'Etiópia'],
    2,
    'Responde por cerca de um terço de todo o café colhido no planeta.',
    'O Brasil lidera a produção mundial de café há mais de um século, com destaque para Minas Gerais e Espírito Santo.',
    ['cafe', 'brasil', 'bebidas', 'agricultura']
  ),
  makeQ(
    'gas_3',
    'gastronomia',
    'Gastronomia',
    'intermediate',
    'Na cozinha italiana clássica, quais ingredientes compõem exatamente o molho do verdadeiro "Spaghetti alla Carbonara"?',
    ['Creme de leite, bacon, alho e queijo cheddar', 'Guanciale, gemas de ovo, queijo Pecorino Romano e pimenta-do-reino', 'Molho de tomate, carne moída e manjericão', 'Manteiga, sálvia e parmesão'],
    1,
    'A receita tradicional romana não leva creme de leite nem cebola.',
    'A Carbonara autêntica cria sua cremosidade emulsionando gemas, Pecorino Romano, pimenta-do-reino e a água do cozimento com a gordura do guanciale.',
    ['italia', 'massas', 'carbonara', 'culinaria']
  ),
  makeQ(
    'gas_4',
    'gastronomia',
    'Gastronomia',
    'advanced',
    'Qual especiaria, obtida dos estigmas secos da flor Crocus sativus, é considerada a mais cara do mundo por peso?',
    ['Baunilha', 'Cardamomo', 'Açafrão verdadeiro', 'Cúrcuma'],
    2,
    'São necessárias dezenas de milhares de flores colhidas à mão para produzir meio quilo.',
    'O açafrão verdadeiro exige colheita manual minuciosa dos três estigmas vermelhos de cada flor, justificando seu alto valor.',
    ['especiarias', 'acafrao', 'gastronomia']
  ),

  // ======================== TECNOLOGIA & GAMES ========================
  makeQ(
    'tec_1',
    'tecnologia',
    'Tecnologia & Games',
    'beginner',
    'Na computação binária, quantos bits existem em exatamente 1 byte?',
    ['4 bits', '8 bits', '16 bits', '32 bits'],
    1,
    'Permite representar 256 valores distintos (de 0 a 255).',
    '1 byte padrão equivale a 8 bits (um octeto), unidade básica de endereçamento da memória moderna.',
    ['computacao', 'bits', 'hardware']
  ),
  makeQ(
    'tec_2',
    'tecnologia',
    'Tecnologia & Games',
    'intermediate',
    'Quem foi a matemática britânica do século XIX reconhecida como a primeira programadora da história por criar um algoritmo para a Máquina Analítica de Babbage?',
    ['Grace Hopper', 'Ada Lovelace', 'Margaret Hamilton', 'Hedy Lamarr'],
    1,
    'Uma linguagem de programação do Departamento de Defesa dos EUA recebeu seu primeiro nome.',
    'Ada Lovelace publicou em 1843 notas detalhando como a Máquina Analítica de Charles Babbage poderia calcular números de Bernoulli.',
    ['historia da computacao', 'ada lovelace', 'programacao']
  ),
  makeQ(
    'tec_3',
    'tecnologia',
    'Tecnologia & Games',
    'intermediate',
    'Em desenvolvimento web, o que significa a sigla HTTP?',
    ['HyperText Transfer Protocol', 'High Transmission Text Process', 'Hyperlink Terminal Transport Path', 'Host Tracking Transfer Protocol'],
    0,
    'É o protocolo de comunicação criado por Tim Berners-Lee para transferir páginas hipertexto.',
    'HTTP (HyperText Transfer Protocol) é a base da troca de dados entre navegadores e servidores na World Wide Web.',
    ['internet', 'web', 'protocolos']
  ),
  makeQ(
    'tec_4',
    'tecnologia',
    'Tecnologia & Games',
    'advanced',
    'Qual jogo de blocos caindo criado pelo engenheiro soviético Alexey Pajitnov em 1984 se tornou um fenômeno mundial no Game Boy?',
    ['Arkanoid', 'Tetris', 'Pac-Man', 'Lemmings'],
    1,
    'Cada peça é formada por quatro quadrados conectados (tetraminós).',
    'Tetris une "tetra" (quatro) com "tênis" (esporte favorito de Pajitnov) e popularizou os portáteis da Nintendo em 1989.',
    ['games', 'tetris', 'classicos', 'puzzle']
  ),

  // ======================== MITOLOGIA & FOLCLORE ========================
  makeQ(
    'mit_1',
    'mitologia',
    'Mitologia & Folclore',
    'beginner',
    'Na mitologia grega, quem é o deus dos mares, terremotos e cavalos, portando um tridente?',
    ['Zeus', 'Hades', 'Poseidon', 'Apolo'],
    2,
    'Na mitologia romana é chamado de Netuno.',
    'Poseidon governa os oceanos a partir de seu palácio subaquático, irmão de Zeus e Hades.',
    ['grega', 'deuses', 'poseidon']
  ),
  makeQ(
    'mit_2',
    'mitologia',
    'Mitologia & Folclore',
    'intermediate',
    'Na mitologia nórdica, qual é o nome do martelo mágico empunhado por Thor, o deus do trovão?',
    ['Gungnir', 'Mjölnir', 'Stormbreaker', 'Gram'],
    1,
    'Foi forjado pelos anões Brokkr e Sindri com cabo curto.',
    'Mjölnir retorna sempre à mão de Thor após ser arremessado e simboliza tanto proteção quanto tempestade.',
    ['nordica', 'thor', 'mjolnir', 'armas']
  ),
  makeQ(
    'mit_3',
    'mitologia',
    'Mitologia & Folclore',
    'beginner',
    'No folclore brasileiro, qual entidade protege as matas e tem os pés virados para trás para despistar caçadores?',
    ['Saci-Pererê', 'Curupira', 'Boitatá', 'Boto-cor-de-rosa'],
    1,
    'Costuma ter cabelos avermelhados cor de fogo.',
    'O Curupira confunde invasores e caçadores com pegadas ao contrário, defendendo árvores e animais das florestas brasileiras.',
    ['folclore brasileiro', 'curupira', 'lendas', 'brasil']
  ),
  makeQ(
    'mit_4',
    'mitologia',
    'Mitologia & Folclore',
    'advanced',
    'Na mitologia egípcia, qual divindade com cabeça de chacal pesava o coração dos mortos na Balança da Verdade?',
    ['Hórus', 'Anúbis', 'Rá', 'Osíris'],
    1,
    'O coração era pesado contra a pena de Maat.',
    'Anúbis, senhor da mumificação e guardião das necrópoles, conduzia a pesagem das almas no Tribunal de Osíris.',
    ['egipcia', 'anubis', 'egito antigo']
  ),

  // ======================== LITERATURA & ARTE ========================
  makeQ(
    'lit_1',
    'literatura',
    'Literatura & Arte',
    'beginner',
    'Qual pintor pós-impressionista holandês criou a tela "A Noite Estrelada" em 1889?',
    ['Claude Monet', 'Vincent van Gogh', 'Paul Cézanne', 'Pablo Picasso'],
    1,
    'Pintou a obra enquanto estava internado no asilo de Saint-Rémy-de-Provence.',
    'Van Gogh retratou o céu noturno em espirais vibrantes de azul e amarelo em "A Noite Estrelada" (hoje no MoMA, Nova York).',
    ['pintura', 'van gogh', 'arte', 'museus']
  ),
  makeQ(
    'lit_2',
    'literatura',
    'Literatura & Arte',
    'intermediate',
    'Qual evento cultural de fevereiro de 1922 em São Paulo marcou o início oficial do Modernismo brasileiro?',
    ['Bienal do Ibirapuera', 'Semana de Arte Moderna', 'Movimento Tropicalista', 'Festival da Record'],
    1,
    'Aconteceu no Theatro Municipal de São Paulo com Anita Malfatti, Oswald e Mário de Andrade.',
    'A Semana de Arte Moderna de 1922 propôs renovar a literatura, música, pintura e escultura com identidade brasileira.',
    ['modernismo', 'brasil', 'sao paulo', 'arte']
  ),
  makeQ(
    'lit_3',
    'literatura',
    'Literatura & Arte',
    'intermediate',
    'Qual obra de George Orwell introduziu expressões como "Grande Irmão" (Big Brother) e "Novilíngua"?',
    ['Admirável Mundo Novo', 'Fahrenheit 451', '1984', 'A Revolução dos Bichos'],
    2,
    'O título traz o ano futurista em que o livro se ambienta (publicado em 1949).',
    '"1984" retrata um Estado totalitário de vigilância permanente governado pelo Partido e pelo Grande Irmão.',
    ['distopia', 'orwell', 'livros', 'classicos']
  ),
  makeQ(
    'lit_4',
    'literatura',
    'Literatura & Arte',
    'advanced',
    'Qual escritora naturalizada brasileira escreveu clássicos introspectivos como "A Paixão Segundo G.H." e "A Hora da Estrela"?',
    ['Cecília Meireles', 'Rachel de Queiroz', 'Clarice Lispector', 'Lygia Fagundes Telles'],
    2,
    'Nasceu na Ucrânia em 1920 e mudou-se ainda bebê com a família para o Nordeste do Brasil.',
    'Clarice Lispector é um dos maiores nomes da literatura de língua portuguesa no século XX, celebrada pelo fluxo de consciência.',
    ['literatura brasileira', 'clarice lispector', 'autores']
  ),

  // ======================== NATUREZA & ANIMAIS ========================
  makeQ(
    'nat_1',
    'natureza',
    'Natureza & Animais',
    'beginner',
    'Qual é o maior animal conhecido que já existiu na história da Terra, ultrapassando 28 metros de comprimento?',
    ['Tiranossauro Rex', 'Baleia-azul', 'Tubarão-baleia', 'Lula-colossal'],
    1,
    'É um mamífero marinho filtrador de krill.',
    'A baleia-azul pode atingir cerca de 30 metros e 150 toneladas, superando em massa até os maiores dinossauros saurópodes.',
    ['animais', 'oceanos', 'mamiferos', 'recordes']
  ),
  makeQ(
    'nat_2',
    'natureza',
    'Natureza & Animais',
    'intermediate',
    'Qual bioma brasileiro ocupa principalmente os estados de Mato Grosso e Mato Grosso do Sul e é a maior planície alagável do mundo?',
    ['Cerrado', 'Caatinga', 'Pantanal', 'Pampa'],
    2,
    'Abriga grande concentração de tuiuiús, ariranhas e onças-pintadas.',
    'O Pantanal passa por cheias sazonais que sustentam uma das mais ricas biodiversidades de água doce do planeta.',
    ['biomas', 'brasil', 'pantanal', 'ecologia']
  ),
  makeQ(
    'nat_3',
    'natureza',
    'Natureza & Animais',
    'intermediate',
    'Qual ave é capaz de voar para trás e bater as asas dezenas de vezes por segundo para pairar no ar diante das flores?',
    ['Andorinha', 'Beija-flor', 'Martim-pescador', 'Albatroz'],
    1,
    'Alimenta-se principalmente de néctar.',
    'O beija-flor possui articulação especial nos ombros que gera sustentação tanto no movimento descendente quanto no ascendente da asa.',
    ['aves', 'beija-flor', 'biologia', 'animais']
  ),
  makeQ(
    'nat_4',
    'natureza',
    'Natureza & Animais',
    'advanced',
    'Quantos corações possui um polvo comum (Octopus vulgaris)?',
    ['1 coração', '2 corações', '3 corações', '4 corações'],
    2,
    'Dois bombeiam sangue para as brânquias e um para o restante do corpo.',
    'Os polvos têm três corações e sangue azulado rico em cobre (hemocianina), adaptado a ambientes marinhos com menos oxigênio.',
    ['oceanos', 'polvo', 'biologia', 'curiosidades']
  ),
];

// ======================== PROCEDURAL INFINITE MATH GENERATOR ========================
function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildNumericOptions(
  correctValue: number,
  offsets: number[],
  suffix = ''
): { options: [string, string, string, string]; correctIndex: number } {
  const uniqueDistractors: number[] = [];
  for (const off of offsets) {
    const candidate = correctValue + off;
    if (candidate !== correctValue && !uniqueDistractors.includes(candidate)) {
      uniqueDistractors.push(candidate);
    }
    if (uniqueDistractors.length === 3) break;
  }
  let bump = 1;
  while (uniqueDistractors.length < 3) {
    const candidate = correctValue + bump;
    if (!uniqueDistractors.includes(candidate) && candidate !== correctValue) {
      uniqueDistractors.push(candidate);
    }
    bump++;
  }
  const rawList = [correctValue, ...uniqueDistractors].map((n) => ({
    val: `${n}${suffix}`,
    correct: n === correctValue,
  }));
  const mixed = shuffle(rawList);
  const correctIndex = mixed.findIndex((item) => item.correct);
  return {
    options: [mixed[0].val, mixed[1].val, mixed[2].val, mixed[3].val],
    correctIndex,
  };
}

export function generateProceduralMathQuestion(
  difficulty: DifficultyLevel,
  seedIdx: number
): QuizQuestion {
  const uid = `math_gen_${Date.now()}_${seedIdx}_${randInt(100, 999)}`;
  const kind = seedIdx % 4;

  if (difficulty === 'beginner') {
    if (kind === 0) {
      const a = randInt(12, 48);
      const b = randInt(14, 39);
      const ans = a + b;
      const { options, correctIndex } = buildNumericOptions(ans, [-10, -2, 10, 4]);
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Quanto é ${a} + ${b}?`,
        options,
        correctIndex,
        `Some primeiro as dezenas (${Math.floor(a / 10) * 10} + ${Math.floor(b / 10) * 10}) e depois as unidades.`,
        `${a} + ${b} = ${ans}. Somar dezenas e unidades separadamente agiliza o cálculo mental.`,
        ['matematica', 'aritmetica', 'soma', 'calculo']
      );
    }
    if (kind === 1) {
      const a = randInt(6, 13);
      const b = randInt(4, 12);
      const ans = a * b;
      const { options, correctIndex } = buildNumericOptions(ans, [-a, a, -2, 4]);
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Qual é o resultado da multiplicação ${a} × ${b}?`,
        options,
        correctIndex,
        `Pense em ${a} grupos de ${b} unidades.`,
        `${a} × ${b} = ${ans}.`,
        ['matematica', 'multiplicacao', 'tabuada']
      );
    }
    if (kind === 2) {
      const base = randInt(4, 15);
      const ans = base * 4;
      const { options, correctIndex } = buildNumericOptions(ans, [-base, base, -4, 8], ' cm');
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Qual é o perímetro de um quadrado cujo lado mede ${base} cm?`,
        options,
        correctIndex,
        'Um quadrado possui 4 lados iguais.',
        `Perímetro = 4 × lado = 4 × ${base} = ${ans} cm.`,
        ['matematica', 'geometria', 'perimetro', 'quadrado']
      );
    }
    const total = randInt(2, 9) * 10;
    const ans = total / 2;
    const { options, correctIndex } = buildNumericOptions(ans, [-5, 5, 10, -10]);
    return makeQ(
      uid,
      'matematica',
      'Matemática',
      difficulty,
      `Quanto é 50% de ${total}?`,
      options,
      correctIndex,
      '50% equivale exatamente à metade.',
      `50% de ${total} é ${total} ÷ 2 = ${ans}.`,
      ['matematica', 'porcentagem', 'fracoes']
    );
  }

  if (difficulty === 'intermediate') {
    if (kind === 0) {
      const pct = [15, 20, 25, 30, 40][randInt(0, 4)];
      const base = randInt(4, 18) * 20;
      const ans = (pct * base) / 100;
      const { options, correctIndex } = buildNumericOptions(ans, [-10, 10, -4, 8]);
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Qual é o valor de ${pct}% de ${base}?`,
        options,
        correctIndex,
        `Calcule 10% de ${base} (= ${base / 10}) e multiplique por ${pct / 10}.`,
        `${pct}% de ${base} = (${pct} ÷ 100) × ${base} = ${ans}.`,
        ['matematica', 'porcentagem', 'calculo']
      );
    }
    if (kind === 1) {
      const x = randInt(3, 14);
      const mult = randInt(2, 6);
      const offset = randInt(3, 15);
      const rhs = mult * x + offset;
      const { options, correctIndex } = buildNumericOptions(x, [-2, -1, 1, 3]);
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Resolva a equação de 1º grau: ${mult}x + ${offset} = ${rhs}. Qual é o valor de x?`,
        options,
        correctIndex,
        `Subtraia ${offset} dos dois lados antes de dividir por ${mult}.`,
        `${mult}x = ${rhs} − ${offset} = ${rhs - offset}. Portanto, x = ${rhs - offset} ÷ ${mult} = ${x}.`,
        ['matematica', 'algebra', 'equacoes']
      );
    }
    if (kind === 2) {
      const b = randInt(6, 18);
      const h = randInt(4, 14);
      const ans = (b * h) / 2;
      const { options, correctIndex } = buildNumericOptions(ans, [b, -4, 6, b * h - ans], ' cm²');
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Qual é a área de um triângulo com base de ${b} cm e altura de ${h} cm?`,
        options,
        correctIndex,
        'A área do triângulo é (base × altura) dividido por 2.',
        `Área = (${b} × ${h}) ÷ 2 = ${b * h} ÷ 2 = ${ans} cm².`,
        ['matematica', 'geometria', 'area', 'triangulo']
      );
    }
    const a1 = randInt(3, 11);
    const diff = randInt(4, 9);
    const n = randInt(5, 8);
    const ans = a1 + (n - 1) * diff;
    const seq = `${a1}, ${a1 + diff}, ${a1 + 2 * diff}, ${a1 + 3 * diff}`;
    const { options, correctIndex } = buildNumericOptions(ans, [-diff, diff, -2, 3]);
    return makeQ(
      uid,
      'matematica',
      'Matemática',
      difficulty,
      `Na progressão aritmética (${seq}, ...), qual é o ${n}º termo?`,
      options,
      correctIndex,
      `A razão constante é +${diff} a cada passo.`,
      `Fórmula do termo geral: a_${n} = ${a1} + (${n} − 1) × ${diff} = ${ans}.`,
      ['matematica', 'sequencias', 'logica', 'pa']
    );
  }

  if (difficulty === 'advanced') {
    if (kind === 0) {
      const triples: Array<[number, number, number]> = [
        [3, 4, 5],
        [5, 12, 13],
        [6, 8, 10],
        [8, 15, 17],
        [9, 12, 15],
      ];
      const [a, b, c] = triples[randInt(0, triples.length - 1)];
      const { options, correctIndex } = buildNumericOptions(c, [-2, 2, -1, 4], ' cm');
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Um triângulo retângulo tem catetos medindo ${a} cm e ${b} cm. Qual é o comprimento da hipotenusa?`,
        options,
        correctIndex,
        `Aplique o Teorema de Pitágoras: c² = ${a}² + ${b}².`,
        `c = √(${a}² + ${b}²) = √(${a * a} + ${b * b}) = √${c * c} = ${c} cm.`,
        ['matematica', 'pitagoras', 'geometria', 'triangulo']
      );
    }
    if (kind === 1) {
      const base = randInt(2, 4);
      const exp = base === 2 ? randInt(5, 8) : base === 3 ? randInt(3, 5) : randInt(3, 4);
      const ans = Math.pow(base, exp);
      const { options, correctIndex } = buildNumericOptions(ans, [base * 2, -base * 2, base, 16]);
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `Quanto vale a potência ${base}^${exp}?`,
        options,
        correctIndex,
        `Multiplique ${base} por ele mesmo ${exp} vezes.`,
        `${base}^${exp} = ${ans}.`,
        ['matematica', 'potenciacao', 'algebra']
      );
    }
    if (kind === 2) {
      const n = randInt(5, 7);
      const fact = n === 5 ? 120 : n === 6 ? 720 : 5040;
      const { options, correctIndex } = buildNumericOptions(fact, [-24, 24, n * 10, -n * 8]);
      return makeQ(
        uid,
        'matematica',
        'Matemática',
        difficulty,
        `De quantas maneiras distintas ${n} pessoas podem formar uma fila? (Calcule ${n}!)`,
        options,
        correctIndex,
        `Use permutação simples: ${n} × ${n - 1} × ... × 1.`,
        `${n}! = ${fact} formas distintas de organizar a fila.`,
        ['matematica', 'combinatoria', 'fatorial']
      );
    }
    const r = randInt(3, 8);
    const ans = r * r;
    const { options, correctIndex } = buildNumericOptions(ans, [-r, r, -2, 6], 'π cm²');
    return makeQ(
      uid,
      'matematica',
      'Matemática',
      difficulty,
      `Qual é a área exata de um círculo de raio ${r} cm (em função de π)?`,
      options,
      correctIndex,
      'A área do círculo é π × r².',
      `Área = π × ${r}² = ${ans}π cm².`,
      ['matematica', 'geometria', 'circulo', 'pi']
    );
  }

  // master
  if (kind === 0) {
    const base = [2, 3, 5][randInt(0, 2)];
    const exp = randInt(3, 5);
    const val = Math.pow(base, exp);
    const { options, correctIndex } = buildNumericOptions(exp, [-1, 1, 2, -2]);
    return makeQ(
      uid,
      'matematica',
      'Matemática',
      difficulty,
      `Qual é o valor de log_${base}(${val})?`,
      options,
      correctIndex,
      `Pergunte-se: a qual expoente devemos elevar ${base} para obter ${val}?`,
      `Como ${base}^${exp} = ${val}, temos log_${base}(${val}) = ${exp}.`,
      ['matematica', 'logaritmos', 'algebra']
    );
  }
  if (kind === 1) {
    const n = randInt(6, 9);
    const k = 2;
    const ans = (n * (n - 1)) / k;
    const { options, correctIndex } = buildNumericOptions(ans, [-3, 3, n, -n + 1]);
    return makeQ(
      uid,
      'matematica',
      'Matemática',
      difficulty,
      `Em um torneio com ${n} enxadristas em que todos jogam entre si uma única vez, quantas partidas acontecem no total?`,
      options,
      correctIndex,
      `É uma combinação C(${n}, 2) = ${n} × (${n} − 1) ÷ 2.`,
      `C(${n}, 2) = (${n} × ${n - 1}) ÷ 2 = ${ans} partidas.`,
      ['matematica', 'combinatoria', 'xadrez', 'probabilidade']
    );
  }
  if (kind === 2) {
    const sum = randInt(10, 18);
    const a = randInt(3, sum - 3);
    const b = sum - a;
    const prod = a * b;
    const ans = Math.max(a, b);
    const { options, correctIndex } = buildNumericOptions(ans, [-1, 1, 2, -2]);
    return makeQ(
      uid,
      'matematica',
      'Matemática',
      difficulty,
      `As raízes da equação x² − ${sum}x + ${prod} = 0 têm soma ${sum} e produto ${prod}. Qual é a MAIOR raiz?`,
      options,
      correctIndex,
      `Procure dois inteiros que somam ${sum} e multiplicam ${prod}.`,
      `Os números são ${a} e ${b} (${a} + ${b} = ${sum} e ${a} × ${b} = ${prod}). A maior raiz é ${ans}.`,
      ['matematica', 'equacoes', 'bhaskara', 'algebra']
    );
  }
  const mod = 7;
  const startDay = randInt(1, 5);
  const offset = randInt(25, 65);
  const ans = (startDay + offset) % mod;
  const { options, correctIndex } = buildNumericOptions(ans, [1, -1, 2, -2]);
  return makeQ(
    uid,
    'matematica',
    'Matemática',
    difficulty,
    `Na aritmética modular, qual é o resto da divisão de (${startDay} + ${offset}) por ${mod}?`,
    options,
    correctIndex,
    `Some ${startDay} + ${offset} = ${startDay + offset} e encontre o resto da divisão por ${mod}.`,
    `${startDay + offset} = ${Math.floor((startDay + offset) / mod)} × ${mod} + ${ans}. Logo, o resto é ${ans}.`,
    ['matematica', 'aritmetica modular', 'teoria dos numeros']
  );
}

export interface BuildQuizDeckParams {
  selectedThemes: QuizThemeId[];
  customTopicQuery: string;
  difficulty: DifficultyLevel;
  questionCount: number;
  customDecks?: CustomQuizDeck[];
  activeCustomDeckId?: string | null;
}

export function buildQuizSessionQuestions(params: BuildQuizDeckParams): {
  questions: QuizQuestion[];
  resolvedLabel: string;
  matchedQueryCount: number;
} {
  const {
    selectedThemes,
    customTopicQuery,
    difficulty,
    questionCount,
    customDecks = [],
    activeCustomDeckId,
  } = params;

  // 1. User-created custom deck
  if (activeCustomDeckId) {
    const deck = customDecks.find((d) => d.id === activeCustomDeckId);
    if (deck && deck.questions.length > 0) {
      const picked = shuffle(deck.questions).slice(0, Math.max(questionCount, deck.questions.length));
      return {
        questions: picked.slice(0, questionCount),
        resolvedLabel: deck.title,
        matchedQueryCount: picked.length,
      };
    }
  }

  const normalizedQuery = normalizeTopicText(customTopicQuery);
  const allCustomQuestions = customDecks.flatMap((d) => d.questions);
  const fullPool = [...CURATED_QUIZ_BANK, ...allCustomQuestions];

  // 2. If user typed a custom topic search/keywords
  if (normalizedQuery.length >= 2) {
    const queryTokens = normalizedQuery
      .split(/[\s,;+/]+/)
      .map((t) => t.trim())
      .filter((t) => t.length >= 2);

    const scored = fullPool
      .map((q) => {
        const hay = normalizeTopicText(
          `${q.themeId} ${q.themeLabel} ${q.prompt} ${q.explanation} ${q.topicTags.join(' ')}`
        );
        let score = 0;
        if (hay.includes(normalizedQuery)) score += 10;
        for (const tok of queryTokens) {
          if (normalizeTopicText(q.themeLabel).includes(tok)) score += 6;
          if (q.topicTags.some((tag) => normalizeTopicText(tag).includes(tok))) score += 5;
          if (hay.includes(tok)) score += 2;
        }
        if (q.difficulty === difficulty) score += 1;
        return { q, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    const mathQueryMatch = queryTokens.some((t) =>
      ['matematica', 'calculo', 'algebra', 'geometria', 'equacao', 'equacoes', 'numeros', 'porcentagem', 'logica'].includes(t)
    );

    const matchedList = scored.map((s) => s.q);
    if (mathQueryMatch) {
      for (let i = 0; i < questionCount; i++) {
        matchedList.push(generateProceduralMathQuestion(difficulty, i));
      }
    }

    if (matchedList.length > 0) {
      const topPool = matchedList.slice(0, Math.max(questionCount * 2, 12));
      const chosen = shuffle(topPool).slice(0, questionCount);
      // Fill remainder if narrow keyword matched < questionCount
      if (chosen.length < questionCount) {
        const usedIds = new Set(chosen.map((q) => q.id));
        const fallback = shuffle(fullPool.filter((q) => !usedIds.has(q.id)));
        while (chosen.length < questionCount && fallback.length > 0) {
          chosen.push(fallback.shift()!);
        }
      }
      return {
        questions: chosen,
        resolvedLabel: `Tema: ${customTopicQuery.trim()}`,
        matchedQueryCount: scored.length + (mathQueryMatch ? questionCount : 0),
      };
    }

    // No direct keyword match: build an interdisciplinary set labeled honestly with their search
    const fallbackMix = shuffle(fullPool).slice(0, Math.max(0, questionCount - 2));
    fallbackMix.push(generateProceduralMathQuestion(difficulty, 0));
    fallbackMix.push(generateProceduralMathQuestion(difficulty, 1));
    return {
      questions: shuffle(fallbackMix).slice(0, questionCount),
      resolvedLabel: `${customTopicQuery.trim()} · Mix Geral`,
      matchedQueryCount: 0,
    };
  }

  // 3. Selected curated themes
  const effectiveThemes: QuizThemeId[] =
    selectedThemes.length === 0 || selectedThemes.includes('aleatorio')
      ? ['aleatorio']
      : selectedThemes;

  const isAll = effectiveThemes.includes('aleatorio');
  let pool: QuizQuestion[] = [];

  if (isAll) {
    pool = [...fullPool];
    const mathFill = Math.max(2, Math.floor(questionCount / 4));
    for (let i = 0; i < mathFill; i++) {
      pool.push(generateProceduralMathQuestion(difficulty, i));
    }
  } else {
    pool = fullPool.filter((q) => effectiveThemes.includes(q.themeId));
    if (effectiveThemes.includes('matematica')) {
      const targetMath =
        effectiveThemes.length === 1 ? questionCount : Math.ceil(questionCount / effectiveThemes.length);
      for (let i = 0; i < targetMath; i++) {
        pool.push(generateProceduralMathQuestion(difficulty, i));
      }
    }
  }

  // Prefer matching difficulty first, then mix adjacent difficulties if needed
  const exactDiff = shuffle(pool.filter((q) => q.difficulty === difficulty));
  const otherDiff = shuffle(pool.filter((q) => q.difficulty !== difficulty));
  const combined = [...exactDiff, ...otherDiff];

  const uniqueById: QuizQuestion[] = [];
  const seen = new Set<string>();
  for (const item of combined) {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      uniqueById.push(item);
    }
  }

  // If a single niche curated theme has fewer than questionCount questions, top up with procedural math or related mix only if needed
  while (uniqueById.length < questionCount) {
    if (effectiveThemes.includes('matematica') || isAll) {
      uniqueById.push(generateProceduralMathQuestion(difficulty, uniqueById.length + 10));
    } else {
      const extra = shuffle(fullPool.filter((q) => !seen.has(q.id)));
      if (extra.length === 0) break;
      seen.add(extra[0].id);
      uniqueById.push(extra[0]);
    }
  }

  const label = isAll
    ? 'Mix Geral (Todos os Temas)'
    : effectiveThemes
        .map((id) => QUIZ_THEMES.find((t) => t.id === id)?.label || id)
        .slice(0, 3)
        .join(' + ') + (effectiveThemes.length > 3 ? ` +${effectiveThemes.length - 3}` : '');

  return {
    questions: uniqueById.slice(0, questionCount),
    resolvedLabel: label,
    matchedQueryCount: uniqueById.length,
  };
}

export function createInitialQuizState(params: {
  selectedThemes: QuizThemeId[];
  customTopicQuery: string;
  mode: QuizMode;
  difficulty: DifficultyLevel;
  questionCount: number;
  timeLimitSec: number;
  customDecks?: CustomQuizDeck[];
  activeCustomDeckId?: string | null;
}): QuizGameState {
  const { questions, resolvedLabel } = buildQuizSessionQuestions({
    selectedThemes: params.selectedThemes,
    customTopicQuery: params.customTopicQuery,
    difficulty: params.difficulty,
    questionCount: params.questionCount,
    customDecks: params.customDecks,
    activeCustomDeckId: params.activeCustomDeckId,
  });

  const themeId =
    params.activeCustomDeckId ||
    (params.customTopicQuery.trim()
      ? 'personalizado'
      : params.selectedThemes.length === 1
        ? params.selectedThemes[0]
        : 'aleatorio');

  return {
    themeId,
    themeLabel: resolvedLabel,
    selectedThemes: params.selectedThemes,
    customTopicQuery: params.customTopicQuery,
    mode: params.mode,
    difficulty: params.difficulty,
    timeLimitSec: params.mode === 'learning' ? 0 : params.timeLimitSec,
    questions,
    currentIndex: 0,
    activePlayer: 1,
    scoreP1: 0,
    scoreP2: 0,
    correctP1: 0,
    correctP2: 0,
    streak: 0,
    bestStreak: 0,
    eliminatedOptions: [],
    hintRevealed: false,
    lastChosenIndex: null,
    phase: 'answering',
  };
}

export function classifyQuizAnswer(
  isCorrect: boolean,
  usedHint: boolean,
  timeSpentSec: number
): MoveClassification {
  if (!isCorrect) return 'mistake';
  if (!usedHint && timeSpentSec <= 6) return 'brilliant';
  if (!usedHint && timeSpentSec <= 14) return 'excellent';
  return 'good';
}

export function submitQuizAnswer(params: {
  state: QuizGameState;
  history: QuizAnalyzedStep[];
  chosenIndex: number | null; // null = tempo esgotado
  timeSpentSec: number;
}): {
  nextState: QuizGameState;
  nextHistory: QuizAnalyzedStep[];
  isCorrect: boolean;
  pointsEarned: number;
} {
  const { state, history, chosenIndex, timeSpentSec } = params;
  const currentQ = state.questions[state.currentIndex];
  if (!currentQ || state.phase !== 'answering') {
    return { nextState: state, nextHistory: history, isCorrect: false, pointsEarned: 0 };
  }

  const isCorrect = chosenIndex !== null && chosenIndex === currentQ.correctIndex;
  const usedHint = state.hintRevealed || state.eliminatedOptions.length > 0;

  let pointsEarned = 0;
  let nextStreak = state.streak;
  if (isCorrect) {
    nextStreak = state.mode === 'local' ? state.streak : state.streak + 1;
    const basePoints = 100;
    const streakBonus = state.mode === 'local' ? 0 : Math.min(50, (nextStreak - 1) * 15);
    const speedBonus =
      state.timeLimitSec > 0
        ? Math.max(0, Math.round(((state.timeLimitSec - timeSpentSec) / state.timeLimitSec) * 30))
        : 0;
    const hintPenalty = usedHint ? 0.7 : 1;
    pointsEarned = Math.round((basePoints + streakBonus + speedBonus) * hintPenalty);
  } else if (state.mode !== 'local') {
    nextStreak = 0;
  }

  const bestStreak = Math.max(state.bestStreak, nextStreak);
  const playerSlot = state.activePlayer;

  const step: QuizAnalyzedStep = {
    stepNumber: history.length + 1,
    questionId: currentQ.id,
    themeLabel: currentQ.themeLabel,
    prompt: currentQ.prompt,
    options: currentQ.options,
    correctIndex: currentQ.correctIndex,
    chosenIndex,
    playerSlot,
    isCorrect,
    usedHint,
    timeSpentSec: Math.max(0, Math.round(timeSpentSec)),
    pointsEarned,
    classification: classifyQuizAnswer(isCorrect, usedHint, timeSpentSec),
    explanation: currentQ.explanation,
  };

  const nextState: QuizGameState = {
    ...state,
    scoreP1: playerSlot === 1 ? state.scoreP1 + pointsEarned : state.scoreP1,
    scoreP2: playerSlot === 2 ? state.scoreP2 + pointsEarned : state.scoreP2,
    correctP1: playerSlot === 1 && isCorrect ? state.correctP1 + 1 : state.correctP1,
    correctP2: playerSlot === 2 && isCorrect ? state.correctP2 + 1 : state.correctP2,
    streak: nextStreak,
    bestStreak,
    lastChosenIndex: chosenIndex,
    phase: 'feedback',
  };

  return {
    nextState,
    nextHistory: [...history, step],
    isCorrect,
    pointsEarned,
  };
}

export function advanceQuizQuestion(state: QuizGameState): QuizGameState {
  if (state.phase !== 'feedback') return state;
  const nextIdx = state.currentIndex + 1;
  if (nextIdx >= state.questions.length) {
    return {
      ...state,
      phase: 'completed',
    };
  }
  const nextPlayer: 1 | 2 = state.mode === 'local' ? (state.activePlayer === 1 ? 2 : 1) : 1;
  return {
    ...state,
    currentIndex: nextIdx,
    activePlayer: nextPlayer,
    eliminatedOptions: [],
    hintRevealed: false,
    lastChosenIndex: null,
    phase: 'answering',
  };
}

export function revealQuizHint5050(state: QuizGameState): QuizGameState {
  const q = state.questions[state.currentIndex];
  if (!q || state.phase !== 'answering') return state;
  if (state.eliminatedOptions.length > 0) {
    return { ...state, hintRevealed: true };
  }
  const wrongIndices = [0, 1, 2, 3].filter((i) => i !== q.correctIndex);
  const toEliminate = shuffle(wrongIndices).slice(0, 2);
  return {
    ...state,
    eliminatedOptions: toEliminate,
    hintRevealed: true,
  };
}

export function computeQuizAccuracy(history: QuizAnalyzedStep[]): number {
  if (history.length === 0) return 100;
  const correct = history.filter((h) => h.isCorrect).length;
  return Math.round((correct / history.length) * 100);
}
