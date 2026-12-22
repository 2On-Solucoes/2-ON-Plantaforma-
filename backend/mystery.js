'use strict';

const crypto = require('crypto');

const CASES = [
  {
    id:'farol-001',kind:'campaign',title:'O Farol das Promessas',sceneImage:'./assets/mystery/farol.svg',
    synopsis:'Uma lente desaparece. Uma carta de amor, escondida durante quarenta anos, pode mudar a história de uma ilha.',
    intro:'A tempestade fechou o mar e deixou seis pessoas presas no velho farol. Às 22h17, a luz apagou-se. Quando voltou, a lente de cristal tinha desaparecido. Na mesma noite, alguém encontrou uma fotografia antiga com duas pessoas que juraram nunca mais se separar.',
    chronology:['20h40 — O jantar termina e a tempestade aproxima-se.','21h05 — Luena discute com o capitão sobre a venda do farol.','21h32 — Mateus vê uma luz no arquivo fechado.','21h55 — O gerador falha por alguns segundos.','22h08 — Uma porta metálica bate no piso superior.','22h17 — O farol apaga-se.','22h24 — A lente desapareceu.','22h41 — Uma carta aparece rasgada junto à escada.'],
    suspects:[
      {id:'rosa',name:'Rosa — cozinheira',role:'Conhece os hábitos de todos e ouviu uma discussão no jantar.'},
      {id:'mateus',name:'Mateus — pescador',role:'Cresceu na ilha. Guarda uma fotografia que nunca mostra a ninguém.'},
      {id:'luena',name:'Luena — historiadora',role:'Estuda a história do farol e tem acesso ao arquivo antigo.'},
      {id:'nelson',name:'Nelson — jardineiro',role:'Foi visto perto da entrada de serviço durante a tempestade.'},
      {id:'brito',name:'Capitão Brito',role:'Quer vender a lente a um coleccionador e sair da ilha.'},
      {id:'kiara',name:'Kiara — fotógrafa',role:'Fotografou a sala antes e depois do apagão.'}
    ],
    culprit:'luena',
    finale:'Luena escondeu a lente para impedir que o capitão a vendesse. Dentro do suporte encontrou uma carta de Amélia, antiga guardiã do farol, para Tomás, um marinheiro por quem se apaixonara apesar da rivalidade entre as famílias. A carta provava que a ilha escondera uma história de amor e uma promessa de regresso. Luena queria revelar a verdade primeiro; errou ao esconder a peça sem avisar ninguém. Mateus reconheceu a caligrafia: era a mesma da carta que a avó lhe deixara.',
    stages:[
      {type:'search',title:'Capítulo 1 — A sala da tempestade',scene:'O relógio parou às 22h17',narrative:'A água escorre pelas janelas. O cheiro a sal mistura-se com o pó dos livros. Há objectos fora do lugar: alguém procurou alguma coisa antes de a luz desaparecer.',dialogue:[{name:'Rosa',text:'Ouvi passos no corredor. Não eram passos de quem estava perdido… eram de quem sabia exactamente onde ia.'},{name:'Mateus',text:'Aquela porta só abre com a chave antiga. E a chave não devia sair do arquivo.'}],prompt:'Examina a sala e encontra os três objectos que revelam quem preparou o acesso ao mecanismo.',items:[{id:'shell',label:'Concha',icon:'🐚'},{id:'key',label:'Chave antiga',icon:'🗝️'},{id:'rope',label:'Corda',icon:'🪢'},{id:'log',label:'Livro de registos',icon:'📓'},{id:'fish',label:'Peixe de madeira',icon:'🐟'},{id:'lens',label:'Pano da lente',icon:'🔍'},{id:'bottle',label:'Garrafa',icon:'🍾'},{id:'map',label:'Mapa de manutenção',icon:'🗺️'},{id:'feather',label:'Pena',icon:'🪶'}],targets:['key','log','map'],clue:{title:'A chave e o mapa',text:'O registo confirma que a chave foi retirada antes do apagão. O mapa assinala uma passagem estreita até ao painel do farol.'}},
      {type:'quiz',title:'Capítulo 2 — O apagão não foi acidente',scene:'O painel ainda está morno',narrative:'O gerador voltou a funcionar, mas a luz principal não acendeu sozinha. Uma marca recente no painel denuncia uma intervenção deliberada.',dialogue:[{name:'Kiara',text:'Na minha fotografia, a alavanca estava levantada. Na fotografia seguinte, estava em baixo.'},{name:'Brito',text:'A tempestade explica muita coisa. Não explica uma mão humana no painel.'}],prompt:'Qual é a explicação que melhor corresponde às marcas encontradas?',options:[{id:'a',text:'A chuva provocou uma avaria espontânea.'},{id:'b',text:'Alguém desligou manualmente o circuito interno.'},{id:'c',text:'O barco cortou a alimentação eléctrica.'}],answer:'b',clue:{title:'Intervenção manual',text:'A falha foi provocada a partir do painel interno. Quem o fez conhecia o edifício e sabia quanto tempo a escuridão duraria.'}},
      {type:'repair',title:'Capítulo 3 — Devolver a luz',scene:'Um feixe atravessa a neblina',narrative:'O mecanismo está desregulado. A equipa precisa de restaurar a sequência das lâmpadas para iluminar a escada escondida.',dialogue:[{name:'Mateus',text:'Quando a luz voltar, não olhem apenas para o mar. Há uma sombra atrás da parede.'}],prompt:'Restaura o circuito. Cada toque altera a lâmpada escolhida e as vizinhas.',clue:{title:'A escada escondida',text:'A luz revela uma passagem estreita atrás do painel. O pó no corrimão foi tocado recentemente.'}},
      {type:'detail',title:'Capítulo 4 — A fotografia cortada',scene:'Um rosto ficou fora do enquadramento',narrative:'Kiara amplia a fotografia tirada minutos antes do apagão. Há um detalhe que não devia estar ali: tecido azul preso à dobradiça, igual ao das luvas de uma das pessoas.',dialogue:[{name:'Kiara',text:'Não é uma sombra. É tecido. E alguém tentou cortar esta parte da fotografia.'}],prompt:'Encontra o detalhe que foi deixado junto à porta do arquivo.',items:[{id:'d1',label:'Relógio',icon:'🕰️'},{id:'d2',label:'Janela',icon:'🪟'},{id:'d3',label:'Luvas azuis',icon:'🧤'},{id:'d4',label:'Livro',icon:'📕'},{id:'d5',label:'Cadeira',icon:'🪑'},{id:'d6',label:'Lâmpada',icon:'💡'},{id:'d7',label:'Mapa',icon:'🗺️'},{id:'d8',label:'Quadro',icon:'🖼️'}],target:'d3',clue:{title:'O tecido azul',text:'As luvas azuis estiveram junto à porta do arquivo. O detalhe liga a pessoa que entrou ao corredor superior.'}},
      {type:'timeline',title:'Capítulo 5 — A promessa interrompida',scene:'Duas horas que não coincidem',narrative:'Os testemunhos parecem contradizer-se. Mas a sequência dos acontecimentos mostra que alguém esteve no arquivo antes de a luz se apagar.',dialogue:[{name:'Rosa',text:'Ouvi a porta antes do apagão. Não depois. Tenho a certeza.'},{name:'Nelson',text:'Então alguém já estava lá dentro quando todos olharam para o mar.'}],prompt:'O que aconteceu imediatamente antes de a luz principal se apagar?',options:[{id:'a',text:'O jantar terminou.'},{id:'b',text:'Uma porta metálica bateu no piso superior.'},{id:'c',text:'A lente foi dada como desaparecida.'}],answer:'b',clue:{title:'A porta metálica',text:'A porta foi ouvida antes do apagão. A pessoa já tinha entrado na zona superior e não precisou de atravessar a sala durante a escuridão.'}},
      {type:'search',title:'Capítulo 6 — O arquivo das cartas',scene:'Papel antigo atrás da madeira',narrative:'Atrás de uma prateleira solta há um compartimento. O pó foi removido recentemente. Dentro dele, a equipa encontra sinais de uma correspondência que alguém tentou manter secreta.',dialogue:[{name:'Mateus',text:'A minha avó falava de uma carta que nunca chegou ao destino. Dizia que o farol guardava uma promessa.'},{name:'Luena',text:'Se essa carta existir, pode explicar por que tentaram apagar o nome de Amélia dos registos.'}],prompt:'Localiza os três vestígios que pertencem ao esconderijo da correspondência.',items:[{id:'letter',label:'Envelope selado',icon:'✉️'},{id:'seal',label:'Selo de cera',icon:'🔴'},{id:'photo',label:'Fotografia antiga',icon:'🖼️'},{id:'coin',label:'Moeda',icon:'🪙'},{id:'shell2',label:'Concha branca',icon:'🐚'},{id:'button',label:'Botão azul',icon:'🔘'},{id:'compass',label:'Bússola',icon:'🧭'},{id:'ribbon',label:'Fita',icon:'🎗️'},{id:'feather2',label:'Pena branca',icon:'🪶'}],targets:['letter','seal','photo'],clue:{title:'A correspondência de Amélia',text:'A carta e a fotografia mostram duas pessoas que prometeram encontrar-se quando o farol voltasse a brilhar. O selo foi partido há pouco tempo.'}},
      {type:'quiz',title:'Capítulo 7 — Quem queria proteger a carta?',scene:'Uma assinatura conhecida',narrative:'A carta não fala de dinheiro nem de um roubo. Fala de duas famílias que proibiram um amor e de uma pessoa que regressou à ilha para descobrir a verdade.',dialogue:[{name:'Mateus',text:'O nome Tomás aparece na história da minha família. Nunca soube que Amélia também estava ligada a ele.'},{name:'Kiara',text:'Quem encontrou a carta tentou escondê-la, mas deixou pistas para que alguém a pudesse descobrir.'}],prompt:'Qual seria o motivo mais coerente para esconder a lente e a carta?',options:[{id:'a',text:'Vender a lente e ficar com o dinheiro.'},{id:'b',text:'Impedir a venda e preservar a prova histórica até poder revelar a verdade.'},{id:'c',text:'Destruir a correspondência por não ter valor.'}],answer:'b',clue:{title:'O motivo',text:'A pessoa procurava proteger a história da ilha, mas escolheu agir em segredo. O acesso ao arquivo, as luvas e o conhecimento da lente apontam para alguém que estudava o farol.'}},
      {type:'detail',title:'Capítulo 8 — A última assinatura',scene:'A verdade está no verso',narrative:'A última fotografia tem uma inscrição no verso. A tinta ainda é legível: “A luz há-de encontrar o caminho de volta”. Uma inicial foi apagada, mas o traço da caneta continua visível.',dialogue:[{name:'Rosa',text:'Já não precisamos de adivinhar. Precisamos de coragem para dizer o nome.'}],prompt:'Identifica a pista visual que liga a carta à pessoa que teve acesso ao arquivo.',items:[{id:'f1',label:'Inicial L',icon:'✒️'},{id:'f2',label:'Carimbo',icon:'🔖'},{id:'f3',label:'Mancha de tinta',icon:'🖋️'},{id:'f4',label:'Marca de água',icon:'💧'},{id:'f5',label:'Prego',icon:'📌'},{id:'f6',label:'Pétala',icon:'🌸'}],target:'f1',clue:{title:'A inicial no verso',text:'A inicial L coincide com a assinatura encontrada no livro de consulta do arquivo. Está na hora de apresentar a acusação.'}}
    ]
  },
  {
    id:'mansion-002',kind:'independent',title:'A Mansão das Cartas Perdidas',sceneImage:'./assets/mystery/mansao.svg',
    synopsis:'Um testamento desaparece numa noite de baile. Entre heranças e retratos, uma paixão antiga ameaça vir à luz.',
    intro:'Na véspera da leitura do testamento, a mansão prepara um baile para anunciar o futuro da família. À meia-noite, o documento desaparece do escritório fechado. No jardim, duas pessoas são vistas a trocar uma carta — e juram que nunca se conheceram.',
    chronology:['18h30 — Os convidados chegam para o baile.','19h15 — Helena recebe um envelope sem remetente.','20h00 — Duarte pede para falar com Marta em privado.','21h10 — O gerador é ligado.','21h45 — Uma música antiga toca no salão vazio.','22h05 — Passos são ouvidos na galeria.','23h50 — O escritório é encontrado aberto.','00h10 — O testamento desapareceu.'],
    suspects:[
      {id:'helena',name:'Helena — herdeira',role:'Recebeu uma carta anónima e parece esconder uma decisão importante.'},
      {id:'artur',name:'Artur — mordomo',role:'Conhece todas as chaves e os segredos da casa.'},
      {id:'marta',name:'Marta — arquivista',role:'Organiza os documentos e encontrou uma página falsa no inventário.'},
      {id:'duarte',name:'Duarte — advogado',role:'Prepara a leitura do testamento e tem uma ligação antiga à família.'},
      {id:'ines',name:'Inês — pianista',role:'Tocou uma música que ninguém ouvia há vinte anos.'},
      {id:'tomas',name:'Tomás — jardineiro',role:'Encontrou uma carta escondida debaixo da roseira.'}
    ],
    culprit:'marta',
    finale:'Marta retirou o testamento para impedir que uma página falsificada destruísse a reputação de Helena e revelasse uma antiga promessa entre a mãe de Helena e Duarte. As cartas mostram que o amor dos dois foi sacrificado por uma disputa familiar. Marta pretendia provar a falsificação antes da leitura pública; não queria roubar a herança. A verdade aproxima Helena e Duarte, mas deixa uma pergunta: quantas outras cartas continuam escondidas na mansão?',
    stages:[
      {type:'search',title:'Capítulo 1 — O escritório fechado',scene:'O baile continua, mas falta uma página',narrative:'O salão está cheio de música e conversas, mas o escritório parece abandonado. A fechadura não foi forçada. Há sinais de que alguém procurou um documento específico.',dialogue:[{name:'Artur',text:'Nesta casa, as portas não se abrem à força. Abrem-se com confiança… ou com a chave certa.'},{name:'Helena',text:'O testamento não pode desaparecer hoje. Há pessoas que esperaram a vida inteira por esta noite.'}],prompt:'Encontra os três objectos que revelam uma consulta recente ao arquivo.',items:[{id:'seal',label:'Selo',icon:'📜'},{id:'key',label:'Chave de arquivo',icon:'🗝️'},{id:'cup',label:'Chávena',icon:'☕'},{id:'catalog',label:'Catálogo',icon:'📚'},{id:'flower',label:'Flor',icon:'🌹'},{id:'magnifier',label:'Lupa',icon:'🔍'},{id:'clock',label:'Relógio',icon:'🕰️'},{id:'ink',label:'Tinteiro',icon:'🖋️'},{id:'glove',label:'Luva',icon:'🧤'}],targets:['key','catalog','ink'],clue:{title:'A chave do arquivo',text:'A chave, o catálogo e o tinteiro foram usados depois de o escritório ser trancado. Alguém preparou uma alteração documental.'}},
      {type:'quiz',title:'Capítulo 2 — A carta sem remetente',scene:'Uma frase escrita à mão',narrative:'Helena recebeu um envelope com uma frase: “Não assines antes de conheceres a história completa”. A caligrafia parece antiga, mas a tinta é recente.',dialogue:[{name:'Helena',text:'Passei anos a acreditar que a minha mãe escolheu o silêncio. Talvez alguém tenha escolhido por ela.'}],prompt:'Que elemento pode revelar a origem da carta?',options:[{id:'a',text:'A marca de água e o selo do papel.'},{id:'b',text:'A cor das cortinas.'},{id:'c',text:'A lista de convidados.'}],answer:'a',clue:{title:'Papel de correspondência',text:'A marca de água pertence ao antigo papel de cartas da família. O envelope foi preparado por alguém com acesso ao arquivo.'}},
      {type:'repair',title:'Capítulo 3 — O mecanismo da estante',scene:'Uma passagem atrás dos livros',narrative:'Uma estante esconde um mecanismo antigo. O painel só abre quando as luzes voltam à sequência correcta. Alguém usou a passagem para entrar sem atravessar o corredor.',dialogue:[{name:'Tomás',text:'A roseira junto à janela foi plantada por alguém que esperava uma visita. Nunca deixou de florescer.'}],prompt:'Restaura o mecanismo. Cada toque altera a peça escolhida e as vizinhas.',clue:{title:'A passagem secreta',text:'A estante abre uma passagem até à galeria. O pó foi removido e há marcas recentes no puxador.'}},
      {type:'detail',title:'Capítulo 4 — O retrato no salão',scene:'Uma fita verde no quadro',narrative:'O retrato da antiga senhora da mansão foi retirado da parede e colocado de novo às pressas. Uma fita verde ficou presa na moldura.',dialogue:[{name:'Inês',text:'A música que toquei era a preferida dela. Duarte pediu-me para não a tocar, mas não explicou porquê.'}],prompt:'Identifica o detalhe que não pertence ao retrato original.',items:[{id:'g1',label:'Vaso',icon:'🏺'},{id:'g2',label:'Retrato',icon:'🖼️'},{id:'g3',label:'Fita verde',icon:'🎗️'},{id:'g4',label:'Candelabro',icon:'🕯️'},{id:'g5',label:'Tapete',icon:'🧶'},{id:'g6',label:'Espelho',icon:'🪞'},{id:'g7',label:'Mesa',icon:'🪑'},{id:'g8',label:'Janela',icon:'🪟'}],target:'g3',clue:{title:'A fita verde',text:'A fita estava presa ao retrato e também aparece num envelope guardado no arquivo.'}},
      {type:'timeline',title:'Capítulo 5 — A música da meia-noite',scene:'A mesma melodia, vinte anos depois',narrative:'A música tocada por Inês coincide com a hora em que alguém entrou na galeria. Os horários dos convidados permitem reconstruir quem teve oportunidade de chegar ao escritório.',dialogue:[{name:'Duarte',text:'Há promessas que não desaparecem. Apenas esperam pelo momento certo.'}],prompt:'Qual foi o último acontecimento confirmado antes de o escritório ser encontrado aberto?',options:[{id:'a',text:'Os convidados chegaram.'},{id:'b',text:'Passos foram ouvidos na galeria.'},{id:'c',text:'O gerador foi ligado.'}],answer:'b',clue:{title:'Passos na galeria',text:'A pessoa que atravessou a galeria tinha tempo para usar a passagem secreta e regressar antes da meia-noite.'}},
      {type:'search',title:'Capítulo 6 — O jardim das promessas',scene:'Debaixo da roseira branca',narrative:'No jardim, uma caixa metálica está escondida junto à roseira. Dentro dela há cartas que nunca foram entregues. Duas assinaturas aparecem repetidamente.',dialogue:[{name:'Tomás',text:'Encontrei a caixa por acaso. Não a abri. Algumas histórias merecem ser lidas por quem nelas viveu.'}],prompt:'Recolhe os três elementos que ligam as cartas à família.',items:[{id:'box',label:'Caixa metálica',icon:'📦'},{id:'letter',label:'Carta dobrada',icon:'✉️'},{id:'rose',label:'Rosa seca',icon:'🌹'},{id:'ring',label:'Anel antigo',icon:'💍'},{id:'key2',label:'Chave pequena',icon:'🗝️'},{id:'ribbon',label:'Fita verde',icon:'🎗️'},{id:'watch',label:'Relógio',icon:'⌚'},{id:'photo',label:'Fotografia',icon:'📷'},{id:'coin',label:'Moeda',icon:'🪙'}],targets:['letter','rose','photo'],clue:{title:'Cartas nunca entregues',text:'As cartas revelam uma promessa entre a mãe de Helena e Duarte. O retrato e a fita verde confirmam que a correspondência foi escondida dentro da mansão.'}},
      {type:'quiz',title:'Capítulo 7 — O segredo de Marta',scene:'A página que não devia existir',narrative:'O inventário mostra duas versões da mesma página. Uma delas foi criada recentemente e altera o destino da herança.',dialogue:[{name:'Marta',text:'Não queria que Helena descobrisse tudo diante de estranhos. Mas também não podia deixar que assinasse uma mentira.'}],prompt:'Qual é a razão mais consistente para o desaparecimento temporário do testamento?',options:[{id:'a',text:'Marta queria ficar com a mansão.'},{id:'b',text:'Marta queria impedir a leitura de uma página falsificada até reunir provas.'},{id:'c',text:'Marta perdeu o documento durante o baile.'}],answer:'b',clue:{title:'A página falsificada',text:'A arquivista tinha acesso, motivo e conhecimento para retirar o documento. A sua intenção era provar a falsificação antes da leitura.'}},
      {type:'detail',title:'Capítulo 8 — A assinatura verdadeira',scene:'O selo que fecha o passado',narrative:'A última página tem um selo antigo, quase invisível. Sob a luz, aparece a marca de quem preparou a substituição. A sala fica em silêncio: chegou o momento de acusar.',dialogue:[{name:'Helena',text:'Quero a verdade, mesmo que ela mude tudo o que pensei saber sobre a minha família.'}],prompt:'Encontra o detalhe que identifica quem preparou a nova página.',items:[{id:'m1',label:'Marca do arquivo',icon:'🔖'},{id:'m2',label:'Pena partida',icon:'🪶'},{id:'m3',label:'Mancha verde',icon:'🟢'},{id:'m4',label:'Selo antigo',icon:'📜'},{id:'m5',label:'Pó de giz',icon:'▫️'},{id:'m6',label:'Fio de seda',icon:'🧵'}],target:'m1',clue:{title:'Marca do arquivo',text:'A marca é usada apenas nos documentos tratados pela arquivista. A acusação pode ser apresentada.'}}
    ]
  },
  {
    id:'train-003',kind:'independent',title:'O Comboio das Últimas Cartas',sceneImage:'./assets/mystery/comboio.svg',
    synopsis:'Duas malas são trocadas durante a viagem. Uma gravação antiga revela uma história que alguém tentou apagar.',
    intro:'O comboio nocturno atravessa a serra sob chuva intensa. Uma mala com documentos científicos desaparece e outra, cheia de cartas, surge no seu lugar. Entre passageiros desconhecidos, alguém reconhece uma letra que julgava perdida.',
    chronology:['22h50 — Os passageiros embarcam.','23h05 — O comboio parte.','23h40 — As luzes do corredor oscilam.','00h10 — O revisor verifica os bilhetes.','00h25 — Uma mala aparece junto à carruagem-restaurante.','00h42 — Uma gravação é ouvida no último compartimento.','00h50 — A troca é descoberta.','01h05 — O comboio abranda numa estação sem passageiros.'],
    suspects:[
      {id:'eva',name:'Eva — investigadora',role:'Transporta documentos sobre uma descoberta científica.'},
      {id:'rui',name:'Rui — revisor',role:'Controla os acessos e conhece os horários de todas as carruagens.'},
      {id:'sofia',name:'Sofia — jornalista',role:'Viaja com um gravador e uma mala que não quer abrir.'},
      {id:'paulo',name:'Paulo — músico',role:'Transporta um violino e reconhece uma melodia antiga.'},
      {id:'lidia',name:'Lídia — médica',role:'Recebeu uma carta sem remetente antes de embarcar.'},
      {id:'nuno',name:'Nuno — passageiro',role:'Mudou de lugar duas vezes e evita falar sobre o destino.'}
    ],
    culprit:'sofia',
    finale:'Sofia trocou as malas para recuperar uma gravação que provava que a sua mãe e o pai de Eva tinham tentado reconciliar duas famílias depois de um mal-entendido. A gravação também continha a localização de um arquivo científico que Eva procurava. Sofia queria publicar a história, mas percebeu que precisava primeiro de pedir autorização a Eva. O último comboio não transportava apenas documentos: transportava duas pessoas até à verdade que as famílias adiaram durante décadas.',
    stages:[
      {type:'search',title:'Capítulo 1 — A mala errada',scene:'Uma etiqueta rasgada no corredor',narrative:'A carruagem-restaurante está quase vazia. Duas malas parecem iguais, mas uma etiqueta foi arrancada e o fecho tem riscos recentes.',dialogue:[{name:'Eva',text:'Os documentos não podem desaparecer. Há anos que procuro a origem desta descoberta.'},{name:'Sofia',text:'Talvez a mala que procuras não contenha aquilo que pensas.'}],prompt:'Encontra os três objectos ligados à troca de bagagem.',items:[{id:'tag',label:'Etiqueta',icon:'🏷️'},{id:'ticket',label:'Bilhete',icon:'🎫'},{id:'recorder',label:'Gravador',icon:'🎙️'},{id:'bag',label:'Fecho da mala',icon:'🧳'},{id:'cup',label:'Chávena',icon:'☕'},{id:'note',label:'Bloco de notas',icon:'📓'},{id:'lamp',label:'Candeeiro',icon:'💡'},{id:'map',label:'Mapa da carruagem',icon:'🗺️'},{id:'scarf',label:'Cachecol',icon:'🧣'}],targets:['tag','bag','note'],clue:{title:'A etiqueta removida',text:'A mala foi identificada e aberta por alguém que conhecia a bagagem. O bloco de notas contém o número do compartimento auxiliar.'}},
      {type:'quiz',title:'Capítulo 2 — A chave triangular',scene:'O registo do revisor',narrative:'O revisor confirma que o compartimento auxiliar foi aberto durante a viagem. Só três pessoas poderiam ter acesso à chave triangular.',dialogue:[{name:'Rui',text:'Não perdi a chave. Mas alguém a devolveu ao lugar errado.'}],prompt:'Que registo confirma a abertura do compartimento?',options:[{id:'a',text:'O menu da carruagem.'},{id:'b',text:'O registo de utilização da chave triangular.'},{id:'c',text:'A lista de refeições.'}],answer:'b',clue:{title:'Abertura registada',text:'A chave triangular foi utilizada pouco depois da verificação dos bilhetes.'}},
      {type:'repair',title:'Capítulo 3 — O fecho codificado',scene:'O mecanismo preso pela vibração',narrative:'A vibração do comboio desregulou o fecho. A mala só abre se o mecanismo voltar à posição inicial.',dialogue:[{name:'Paulo',text:'O ritmo das rodas muda antes de uma curva. Esperem pelo próximo balanço.'}],prompt:'Repara o fecho codificado. Cada toque altera a peça escolhida e as vizinhas.',clue:{title:'A mala aberta',text:'O fecho foi reparado sem danificar o conteúdo. Alguém conhecia o mecanismo e teve tempo para o abrir.'}},
      {type:'detail',title:'Capítulo 4 — O reflexo da janela',scene:'Uma cor que não devia estar ali',narrative:'A janela reflecte o corredor. Uma pessoa aparece no reflexo, embora ninguém se recorde de a ter visto junto às malas.',dialogue:[{name:'Lídia',text:'Vi esse cachecol antes. Estava pendurado no último compartimento.'}],prompt:'Encontra o detalhe diferente no reflexo da janela.',items:[{id:'w1',label:'Casaco escuro',icon:'🧥'},{id:'w2',label:'Cachecol amarelo',icon:'🧣'},{id:'w3',label:'Relógio',icon:'⌚'},{id:'w4',label:'Mala cinzenta',icon:'🧳'},{id:'w5',label:'Janela',icon:'🪟'},{id:'w6',label:'Banco',icon:'💺'},{id:'w7',label:'Candeeiro',icon:'💡'},{id:'w8',label:'Bilhete',icon:'🎫'}],target:'w2',clue:{title:'O cachecol amarelo',text:'O reflexo coloca alguém junto ao suporte de bagagem antes da troca ser descoberta.'}},
      {type:'timeline',title:'Capítulo 5 — A gravação às 00h42',scene:'Uma voz atravessa a carruagem',narrative:'Uma gravação antiga toca por alguns segundos. A voz menciona uma estação, uma promessa e duas famílias que deixaram de se falar.',dialogue:[{name:'Sofia',text:'Essa voz… eu conheço-a desde criança. A minha mãe guardava uma cassete igual.'}],prompt:'Qual foi o último acontecimento confirmado antes de a troca ser descoberta?',options:[{id:'a',text:'O comboio partiu.'},{id:'b',text:'Uma mala foi vista junto à carruagem-restaurante.'},{id:'c',text:'O revisor verificou os bilhetes.'}],answer:'b',clue:{title:'A mala junto ao restaurante',text:'A mala foi deslocada depois da verificação dos bilhetes e antes da gravação ser ouvida.'}},
      {type:'search',title:'Capítulo 6 — O compartimento secreto',scene:'Cartas atrás do forro',narrative:'O forro de uma mala esconde um pequeno compartimento. Há cartas, uma fotografia e uma cassete. O nome de Eva aparece numa das folhas.',dialogue:[{name:'Eva',text:'A minha família dizia que ninguém tentou ajudar. Estas cartas contam outra versão.'},{name:'Sofia',text:'A minha mãe escreveu que esperaria até ao último comboio.'}],prompt:'Encontra os três objectos que ligam as cartas à gravação.',items:[{id:'cassette',label:'Cassete',icon:'📼'},{id:'letter',label:'Carta dobrada',icon:'✉️'},{id:'photo',label:'Fotografia',icon:'📷'},{id:'pen',label:'Caneta',icon:'🖊️'},{id:'ticket2',label:'Bilhete antigo',icon:'🎫'},{id:'key2',label:'Chave pequena',icon:'🗝️'},{id:'coin',label:'Moeda',icon:'🪙'},{id:'glove',label:'Luva',icon:'🧤'},{id:'flower',label:'Flor prensada',icon:'🌼'}],targets:['cassette','letter','photo'],clue:{title:'A cassete e as cartas',text:'A gravação confirma que duas pessoas tentaram reconciliar as famílias. A troca foi planeada para recuperar esta prova.'}},
      {type:'quiz',title:'Capítulo 7 — O motivo da troca',scene:'Uma verdade que não cabe numa notícia',narrative:'Sofia admite que procurava a cassete, mas insiste que não queria prejudicar Eva. A investigadora precisa de decidir se acredita nela.',dialogue:[{name:'Eva',text:'Não quero uma história inventada sobre a minha família. Quero ouvir a gravação completa.'},{name:'Sofia',text:'Então vamos ouvi-la juntas. Não vou publicar nada sem a tua autorização.'}],prompt:'Qual é o motivo que melhor explica a troca das malas?',options:[{id:'a',text:'Sofia queria vender os documentos científicos.'},{id:'b',text:'Sofia procurava recuperar uma gravação familiar escondida no forro.'},{id:'c',text:'Sofia confundiu as malas por acidente.'}],answer:'b',clue:{title:'O motivo revelado',text:'A gravação e as cartas mostram que Sofia procurava recuperar uma memória familiar, não os documentos de Eva.'}},
      {type:'detail',title:'Capítulo 8 — A última estação',scene:'Duas assinaturas na mesma carta',narrative:'A última folha tem duas assinaturas e uma data. A estação indicada ainda existe. Quando o comboio abranda, Eva percebe que a viagem não terminou: a investigação apenas abriu uma porta.',dialogue:[{name:'Eva',text:'Quero conhecer a história toda. Mas desta vez, sem esconder nada.'},{name:'Sofia',text:'E eu quero contá-la contigo, se me deixares.'}],prompt:'Encontra a assinatura que liga a carta à pessoa que preparou a troca.',items:[{id:'t1',label:'Assinatura S',icon:'✒️'},{id:'t2',label:'Carimbo da estação',icon:'🚉'},{id:'t3',label:'Mancha de café',icon:'☕'},{id:'t4',label:'Selo vermelho',icon:'🔴'},{id:'t5',label:'Risco de lápis',icon:'✏️'},{id:'t6',label:'Dobra marcada',icon:'📄'}],target:'t1',clue:{title:'A assinatura S',text:'A assinatura coincide com as iniciais de Sofia no registo de bagagem. A acusação pode ser apresentada.'}}
    ]
  }
];

const CHAPTER_ART = {
  'farol-001':['./assets/mystery/farol.svg','./assets/mystery/farol-arquivo.svg','./assets/mystery/farol-carta.svg'],
  'mansion-002':['./assets/mystery/mansao.svg','./assets/mystery/mansao-salao.svg','./assets/mystery/mansao-jardim.svg'],
  'train-003':['./assets/mystery/comboio.svg','./assets/mystery/comboio-compartimento.svg','./assets/mystery/comboio-cartas.svg']
};
for(const mysteryCase of CASES) mysteryCase.stages.forEach((stage,index)=>{stage.sceneImage=CHAPTER_ART[mysteryCase.id][index%3];});

const clone = value => JSON.parse(JSON.stringify(value));
const cross = (board, index) => {
  const row = Math.floor(index / 3), col = index % 3;
  [index, ...(row ? [index - 3] : []), ...(row < 2 ? [index + 3] : []), ...(col ? [index - 1] : []), ...(col < 2 ? [index + 1] : [])]
    .forEach(i => { board[i] = board[i] ? 0 : 1; });
};
function initialBoard() {
  const board = Array(9).fill(1);
  [0, 2, 4, 7].forEach(i => cross(board, i));
  return board;
}
function createProgress() { return {stage:0, clues:[], objectsFound:[], board:initialBoard(), penalty:0, completedAt:null}; }
function publicChallenge(stage, progress) {
  if (!stage) return null;
  const out = {...stage};
  delete out.answer; delete out.targets; delete out.target;
  if (stage.type === 'repair') out.board = progress.board.slice();
  if (stage.type === 'search') out.found = progress.objectsFound.slice();
  return out;
}
function createMysteryService({log=console}={}) {
  const rooms = new Map();
  const clean = (v,n) => String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n);
  const codeAlphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const newCode = () => { let s=''; for(let i=0;i<6;i++) s += codeAlphabet[crypto.randomInt(codeAlphabet.length)]; return s; };
  const progressFor = (room, member) => room.mode === 'race' ? room.progress.get(member.playerId) : room.teamProgress[member.team];
  const teamFor = room => room.mode === 'race' ? null : 'A';
  function publicState(room, playerId) {
    const member = room.members.get(playerId);
    const progress = member ? progressFor(room,member) : null;
    const stage = progress && room.status === 'playing' ? room.caseData.stages[progress.stage] : null;
    const standings = room.mode === 'race'
      ? [...room.members.values()].map(m => ({id:m.playerId,name:m.name,team:null,clues:(room.progress.get(m.playerId)||createProgress()).clues.length,online:!!m.conn,penalty:(room.progress.get(m.playerId)||createProgress()).penalty}))
      : Object.entries(room.teamProgress).map(([team,p]) => ({id:team,name:room.teamNames[team],team,clues:p.clues.length,online:[...room.members.values()].some(m=>m.team===team&&m.conn),penalty:p.penalty}));
    return {
      roomCode:room.code, mode:room.mode, caseId:room.caseData.id, caseTitle:room.caseData.title,
      synopsis:room.caseData.synopsis, intro:room.caseData.intro, chronology:room.caseData.chronology, sceneImage:room.caseData.sceneImage, totalStages:room.caseData.stages.length,
      suspects:room.caseData.suspects, status:room.status, ownerId:room.ownerId,
      players:[...room.members.values()].map(m=>({id:m.playerId,name:m.name,team:m.team,online:!!m.conn})),
      teamNames:room.teamNames, standings, self:{id:playerId,team:member?.team||null},
      progress:progress ? {stage:progress.stage,clues:progress.clues,penalty:progress.penalty,objectsFound:progress.objectsFound,board:progress.board} : null,
      challenge:publicChallenge(stage,progress||{}), winner:room.winner,
      startedAt:room.startedAt, serverTime:Date.now(),
      finale:room.status==='finished' ? room.caseData.finale : null,
      solution:room.status==='finished' ? room.caseData.suspects.find(s=>s.id===room.caseData.culprit)?.name : null
    };
  }
  function sendState(room) {
    for(const member of room.members.values()) if(member.conn && !member.conn.closed)
      member.conn.send({type:'mystery-state',state:publicState(room,member.playerId)});
  }
  function sendError(conn,message,code='mystery-error') { conn.send({type:'mystery-error',message,code}); }
  function addMember(room,conn,team) {
    const existing=room.members.get(conn.playerId);
    if(existing && existing.conn && existing.conn!==conn) {
      existing.conn.mysteryRoomCode=null;
      existing.conn.send({type:'mystery-info',message:'A tua sessão foi retomada noutro dispositivo.'});
    }
    const member=existing||{playerId:conn.playerId,name:conn.name||'Detective',team,conn:null,joinedAt:Date.now(),lastChatAt:0};
    member.name=clean(conn.name,24)||member.name;
    member.team=team;member.conn=conn;room.members.set(conn.playerId,member);
    conn.mysteryRoomCode=room.code;
  }
  function broadcastChat(room,member,text) {
    const msg={name:member.name,text:clean(text,240),at:new Date().toISOString()};
    if(!msg.text)return;
    for(const m of room.members.values()) if(m.conn&&!m.conn.closed)m.conn.send({type:'mystery-chat',message:msg});
  }
  function makeRoom(conn,m) {
    conn.name=clean(m.name,24)||conn.name||'Detective';
    if(conn.mysteryRoomCode) leave(conn);
    if(rooms.size>=1500)return sendError(conn,'O servidor está cheio. Tenta mais tarde.','room-full');
    const caseData=CASES.find(c=>c.id===clean(m.caseId,40));
    if(!caseData)return sendError(conn,'Investigação inválida.','bad-case');
    const mode=['race','teams','cooperative'].includes(m.mode)?m.mode:'race';
    let code=newCode(),attempts=0;while(rooms.has(code)&&attempts++<20)code=newCode();
    if(rooms.has(code))return sendError(conn,'Não foi possível gerar um código de sala.','code-failed');
    const room={code,caseData,mode,status:'lobby',ownerId:conn.playerId,members:new Map(),progress:new Map(),
      teamNames:{A:clean(m.teamA,32)||'Equipa A',B:clean(m.teamB,32)||'Equipa B'},
      teamProgress:{A:createProgress(),B:createProgress()},winner:null,startedAt:null,lastActive:Date.now()};
    addMember(room,conn,'A');
    room.progress.set(conn.playerId,createProgress());
    rooms.set(code,room);
    conn.send({type:'mystery-created',roomCode:code,state:publicState(room,conn.playerId)});
    sendState(room);
  }
  function joinRoom(conn,m) {
    conn.name=clean(m.name,24)||conn.name||'Detective';
    const code=clean(m.roomCode,12).toUpperCase(),room=rooms.get(code);
    if(!room)return sendError(conn,'Sala não encontrada. Confirma o código.','room-not-found');
    if(room.status==='finished')return sendError(conn,'Esta investigação já terminou.','room-finished');
    if(conn.mysteryRoomCode&&conn.mysteryRoomCode!==code)leave(conn);
    if(room.members.has(conn.playerId)) {
      const old=room.members.get(conn.playerId);addMember(room,conn,old.team);
      conn.send({type:'mystery-rejoined',roomCode:code,state:publicState(room,conn.playerId)});sendState(room);return;
    }
    if(room.members.size>=12)return sendError(conn,'A sala atingiu o limite de 12 participantes.','room-full');
    let team='A';
    if(room.mode==='teams') {
      team=m.team==='B'?'B':'A';
      const count=[...room.members.values()].filter(x=>x.team===team).length;
      if(count>=6)return sendError(conn,'Esta equipa já atingiu o limite de participantes.','team-full');
    } else if(room.mode==='race') team='A';
    else team='A';
    addMember(room,conn,team);
    room.progress.set(conn.playerId,createProgress());
    conn.send({type:'mystery-joined',roomCode:code,state:publicState(room,conn.playerId)});
    sendState(room);
  }
  function startRoom(conn) {
    const room=rooms.get(conn.mysteryRoomCode);
    if(!room)return sendError(conn,'Não estás numa sala.','not-in-room');
    if(room.ownerId!==conn.playerId)return sendError(conn,'Só quem criou a sala pode iniciar.','not-owner');
    if(room.status!=='lobby')return sendError(conn,'A investigação já foi iniciada.','already-started');
    if(room.mode==='race'&&room.members.size<2)return sendError(conn,'A corrida precisa de pelo menos dois detectives.','need-players');
    if(room.mode==='teams'&&(![...room.members.values()].some(m=>m.team==='A')||![...room.members.values()].some(m=>m.team==='B')))
      return sendError(conn,'Adiciona pelo menos um participante à Equipa B.','need-teams');
    room.status='playing';room.startedAt=Date.now();room.lastActive=Date.now();sendState(room);
  }
  function completeStage(room,member,progress,stage) {
    progress.clues.push(clone(stage.clue));
    progress.stage++;
    progress.objectsFound=[];
    progress.board=initialBoard();
    if(progress.stage>=room.caseData.stages.length) progress.stage=room.caseData.stages.length;
    sendState(room);
  }
  function action(conn,m) {
    const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
    if(!room||!member)return sendError(conn,'Entra numa sala antes de investigar.','not-in-room');
    if(room.status!=='playing')return sendError(conn,'A investigação ainda não começou.','not-playing');
    if(room.winner)return sendError(conn,'A partida já terminou.','game-finished');
    const progress=progressFor(room,member),stage=room.caseData.stages[progress.stage];
    if(!stage)return sendError(conn,'Já recolheste todas as provas. Faz a acusação final.','all-clues-found');
    const actionType=clean(m.action,20);
    if(stage.type==='search'&&actionType==='object') {
      const id=clean(m.id,24);
      if(!stage.items.some(x=>x.id===id))return sendError(conn,'Objecto inválido.','bad-object');
      if(stage.targets.includes(id)) {
        if(!progress.objectsFound.includes(id))progress.objectsFound.push(id);
        if(stage.targets.every(x=>progress.objectsFound.includes(x)))completeStage(room,member,progress,stage);
        else sendState(room);
      } else {progress.penalty+=5;conn.send({type:'mystery-info',message:'Esse objecto não é uma pista. (+5 segundos)'});sendState(room);}
      return;
    }
    if(stage.type==='detail'&&actionType==='object') {
      const id=clean(m.id,24);
      if(id===stage.target)completeStage(room,member,progress,stage);
      else {progress.penalty+=5;conn.send({type:'mystery-info',message:'Esse detalhe não corresponde. (+5 segundos)'});sendState(room);}
      return;
    }
    if((stage.type==='quiz'||stage.type==='timeline')&&actionType==='answer') {
      const id=clean(m.id,12);
      if(id===stage.answer)completeStage(room,member,progress,stage);
      else {progress.penalty+=10;conn.send({type:'mystery-info',message:'Resposta incorrecta. (+10 segundos)'});sendState(room);}
      return;
    }
    if(stage.type==='repair'&&actionType==='repair') {
      const index=Number(m.index);
      if(!Number.isInteger(index)||index<0||index>8)return sendError(conn,'Movimento inválido.','bad-move');
      cross(progress.board,index);
      if(progress.board.every(v=>v===1))completeStage(room,member,progress,stage);else sendState(room);
      return;
    }
    sendError(conn,'Acção não permitida nesta fase.','bad-action');
  }
  function accuse(conn,m) {
    const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
    if(!room||!member)return sendError(conn,'Não estás numa sala.','not-in-room');
    if(room.status!=='playing')return sendError(conn,'A investigação ainda não começou.','not-playing');
    if(room.winner)return sendError(conn,'A partida já terminou.','game-finished');
    const progress=progressFor(room,member);
    if(progress.stage<room.caseData.stages.length)return sendError(conn,'Ainda faltam provas para a acusação final.','missing-clues');
    const suspect=clean(m.suspectId,32);
    if(suspect!==room.caseData.culprit) {
      progress.penalty+=30;
      conn.send({type:'mystery-info',message:'Acusação incorrecta. Revê as provas. (+30 segundos)'});
      sendState(room);return;
    }
    progress.completedAt=Date.now();
    if(room.mode==='cooperative')room.winner={team:'A',name:room.teamNames.A,completedAt:progress.completedAt};
    else if(room.mode==='teams')room.winner={team:member.team,name:room.teamNames[member.team],completedAt:progress.completedAt,player:member.name};
    else room.winner={playerId:member.playerId,name:member.name,completedAt:progress.completedAt};
    room.status='finished';room.lastActive=Date.now();sendState(room);
  }
  function leave(conn) {
    const code=conn.mysteryRoomCode,room=rooms.get(code);
    if(!room){conn.mysteryRoomCode=null;return;}
    const member=room.members.get(conn.playerId);
    if(member&&member.conn===conn)room.members.delete(conn.playerId);
    conn.mysteryRoomCode=null;
    if(room.ownerId===conn.playerId){const next=[...room.members.values()].find(m=>m.conn)||[...room.members.values()][0];room.ownerId=next?.playerId||null;}
    room.lastActive=Date.now();
    if(!room.members.size)rooms.delete(code);else sendState(room);
    conn.send({type:'mystery-left'});
  }
  function onClose(conn) {
    const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
    if(member&&member.conn===conn){
      member.conn=null;room.lastActive=Date.now();
      if(room.ownerId===conn.playerId){const next=[...room.members.values()].find(m=>m.conn);if(next)room.ownerId=next.playerId;}
      sendState(room);
    }
    conn.mysteryRoomCode=null;
  }
  function handle(conn,m) {
    if(!m||typeof m.type!=='string')return false;
    if(!m.type.startsWith('mystery-'))return false;
    switch(m.type){
      case 'mystery-create': makeRoom(conn,m);break;
      case 'mystery-join': joinRoom(conn,m);break;
      case 'mystery-start': startRoom(conn);break;
      case 'mystery-action': action(conn,m);break;
      case 'mystery-accuse': accuse(conn,m);break;
      case 'mystery-chat': {
        const room=rooms.get(conn.mysteryRoomCode),member=room&&room.members.get(conn.playerId);
        if(!member)return sendError(conn,'Não estás numa sala.','not-in-room');
        const text=clean(m.text,240);
        if(text&&Date.now()-member.lastChatAt>500){member.lastChatAt=Date.now();broadcastChat(room,member,text);}
        break;
      }
      case 'mystery-leave': leave(conn);break;
      case 'mystery-rejoin': {
        const room=rooms.get(clean(m.roomCode,12).toUpperCase()),member=room&&room.members.get(conn.playerId);
        if(!room||!member)return sendError(conn,'Não foi possível recuperar a sala.','rejoin-failed');
        addMember(room,conn,member.team);conn.send({type:'mystery-rejoined',roomCode:room.code,state:publicState(room,conn.playerId)});sendState(room);break;
      }
      default:return false;
    }
    return true;
  }
  const sweeper=setInterval(()=>{
    const now=Date.now();
    for(const room of rooms.values()){
      if(![...room.members.values()].some(m=>m.conn)&&now-room.lastActive>10*60*1000)rooms.delete(room.code);
    }
  },60000);
  if(sweeper.unref)sweeper.unref();
  function shutdown(){clearInterval(sweeper);for(const room of rooms.values())for(const m of room.members.values())if(m.conn){m.conn.mysteryRoomCode=null;m.conn.send({type:'mystery-info',message:'O servidor está a reiniciar. Podes voltar a entrar com o código.'});}}
  return {handle,onClose,shutdown,_rooms:rooms};
}
module.exports={createMysteryService,CASES};
