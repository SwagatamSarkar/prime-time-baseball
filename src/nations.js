// Sixteen national teams for the international modes. Country names are real; every player is invented, from a name pool of the
// nation's own, on a random stream of the nation's own, so no club roster moves. `park` is only the default ground.
const nat = (id, nick, abbr, park, strength, primary, secondary, first, last) =>
  ({ id: `nat-${id}`, nation: true, level: 'major', city: '', nick, abbr, park, strength, colors: { primary, secondary, trim: 0xffffff }, names: { first: first.split(' '), last: last.split(' ') } });

export const NATIONS = [
  nat('usa', 'United States', 'USA', 'midtown', 0.05, 0x14284f, 0xc8102e, 'Cole Hunter Wyatt Tanner Brady Chase Logan Austin Carson Mason Tyler Garrett', 'Whitaker Dawson Mercer Hollis Carver Sutton Maddox Langley Prescott Radford Kincaid Boone'),
  nat('jpn', 'Japan', 'JPN', 'soundside', 0.05, 0x1b2a6b, 0xe60033, 'Haruto Ren Sora Yuto Kaito Daiki Shota Takumi Riku Kenta Yuma Hayato', 'Arakawa Fujimori Hoshino Kurosawa Mizuno Nishida Ogawa Sakamoto Shimizu Takeda Ueno Yoshikawa'),
  nat('dom', 'Dominican Republic', 'DOM', 'palmshore', 0.04, 0x002d62, 0xce1126, 'Wander Juan Rafael Starlin Eloy Yordan Amed Framber Julio Elvis Leury Jeimer', 'Almonte Batista Cabrera Encarnacion Feliz Guzman Lantigua Mejia Peralta Rosario Severino Tejada'),
  nat('ven', 'Venezuela', 'VEN', 'sonoran', 0.03, 0x7b1c2e, 0xf4c430, 'Andres Gleyber Salvador Ronald Eugenio Wilmer Anthony Luis Carlos Jose Ezequiel Keibert', 'Arraez Barrios Contreras Escobar Gimenez Marcano Montilla Parra Rondon Sanoja Urdaneta Villalobos'),
  nat('cub', 'Cuba', 'CUB', 'bayou', 0.02, 0xc8102e, 0x002a8f, 'Yoan Yuli Lourdes Raisel Yandy Aledmys Randy Adolis Yasmani Osvaldo Dayan Lazaro', 'Alfonso Cespedes Despaigne Gourriel Ibanez Mesa Moinelo Quiala Revilla Santiesteban Viciedo Zayas'),
  nat('mex', 'Mexico', 'MEX', 'arroyo', 0.01, 0x006341, 0xce1126, 'Alejandro Isaac Joey Rowdy Julio Ramon Victor Giovanny Taijuan Javier Emmanuel Jonathan', 'Arozarena Barreda Cisneros Duran Figueroa Gamboa Meneses Orozco Paredes Trejo Urias Verdugo'),
  nat('pur', 'Puerto Rico', 'PUR', 'embarcadero', 0.01, 0x0050a4, 0xed1c24, 'Edwin Francisco Javier Enrique Kike Seth Christian Martin Emilio Nelson Vimael Heliot', 'Ayala Berrios Colon Delgado Figueroa Lugo Maldonado Ortiz Pagan Rivera Santana Vazquez'),
  nat('kor', 'South Korea', 'KOR', 'lakeshore', 0.01, 0x0f3a7a, 0xc60c30, 'Minho Jiwon Seojun Hyunwoo Dohyun Jaehyun Sungmin Taeyang Wooseok Junho Kyungsu Donghae', 'Ahn Bae Cho Han Jung Kang Kwon Lim Moon Park Seo Yoon'),
  nat('tpe', 'Chinese Taipei', 'TPE', 'harborwall', 0.0, 0x0033a0, 0xffffff, 'Chieh Wei Po Yu Kuan Tzu Chun Cheng Hao Ting Sheng Yen', 'Chang Chen Chiang Huang Kuo Lai Lin Tsai Wang Wu Yang Yeh'),
  nat('can', 'Canada', 'CAN', 'lakeshore', 0.0, 0xc8102e, 0xffffff, 'Liam Owen Carter Josh Freddie Tyler Bo Cal Denzel Jordan Abraham Otto', 'Bouchard Fraser Gagnon Leblanc Macdonald Naylor Paquette Romano Sinclair Toussaint Tremblay Wiebe'),
  nat('ned', 'Netherlands', 'NED', 'northside', -0.02, 0xf36c21, 0x1b2a6b, 'Xander Didi Jurickson Andrelton Kenley Daan Sem Lars Ruben Joris Thijs Ozzie', 'Bakker Croes DeJong Janssen Martina Profar Richardson Schoop Simmons VanDijk Visser Wever'),
  nat('ita', 'Italy', 'ITA', 'crownfield', -0.02, 0x0055a4, 0xffffff, 'Matteo Lorenzo Vinnie Sal Dominic Nicky Luca Marco Andrea Enzo Gino Rocco', 'Basile Caruso DeLuca Ferrara Fontana Lombardi Marchetti Pasquale Rossetti Sabatino Vitale Zanetti'),
  nat('aus', 'Australia', 'AUS', 'summit', -0.03, 0x00543c, 0xffcd00, 'Lachlan Jarryd Liam Mitch Curtis Aaron Robbie Tim Jake Darcy Kieran Angus', 'Blackley Dale Glendinning Hutchings Kennelly Mead OLoughlin Perkins Rigby Spence Whitefield Wingrove'),
  nat('pan', 'Panama', 'PAN', 'gateway', -0.04, 0x005293, 0xd21034, 'Ruben Christian Edmundo Jaime Jonathan Johan Allen Ivan Humberto Ariel Jose Abdiel', 'Arauz Bethancourt Caballero Camargo Cordoba Espino Herrera Mitre Pino Sosa Tejada Vergara'),
  nat('col', 'Colombia', 'COL', 'peachtree', -0.04, 0xfcd116, 0x003893, 'Giovanny Donovan Harold Jorge Julio Nabil Oscar Reynaldo Dilson Elias Gustavo Meibrys', 'Acosta Alfaro Cabarcas Crismatt Frias Herrera Julio Mercado Quintana Solano Teheran Urshela'),
  nat('gbr', 'Great Britain', 'GBR', 'millrace', -0.05, 0x012169, 0xc8102e, 'Harry Alfie Trayce Nick Chavez Anthony Ian Vance Lewis Callum Rhys Ewan', 'Ashworth Bellingham Cresswell Fairbanks Holloway Kershaw Pemberton Radcliffe Seymour Thornley Waverly Winstanley'),
];
