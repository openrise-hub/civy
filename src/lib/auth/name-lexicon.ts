function toWordSet(words: string): ReadonlySet<string> {
  return new Set(
    words
      .trim()
      .split(/\s+/)
      .filter((w) => w.length > 0),
  );
}

export const KNOWN_GIVEN_NAMES = toWordSet(`
  aaron abel abigail abraham abril adam adela adele adrian adriana adriel agnes agustin aiden aileen aimee aisha akira
  alan alana alba albert alberta alberto alec alejandra alejandro alex alexa alexander alexandra alexia alexis alfonso
  alfred alfredo ali alice alicia alina alison alisson allan allison alma alonso alvaro amada amalia amanda amber amelia
  amelie amir amit amos amy ana anabel anahi ananya anastasia anders andrea andreas andres andrew angel angela angelica
  angelina angelo anika anita anna annabelle anne annette annie anthony antoine anton antonella antonia antonio aoi aranza
  aria ariadna ariana arianna ariel arjun arlo arthur arturo aryan ashley ashlyn astrid athena aubrey audrey augusto aurora
  austin autumn ava avery axel ayan ayden ayla azael
  baptiste barbara barry bartolomeo basil beatrice beatriz becky belen bella ben benjamin bennett bernard bernardo berta
  beth bethany betty bianca billy blair blake blanca bo borja brad bradley brandon brenda brennan brian briana brianna
  bridget brittany brody brooke brooklyn bruna bruno bryan bryce
  caden caio caleb calvin cameron camila camilla camille camilo candela cara carina carl carla carlos carmel carmen carol
  carolina caroline carolyn carrie carter casey cassandra cassidy catalina caterina catherine cayetana cecilia celeste
  celia celine cesar chad chandler chanel charles charlie charlotte chase chloe chris christian christina christine
  christopher cindy claire clara clarissa clark claudia claudio clayton cleo clifford clint clive cody cole colin collin
  connie connor conor constanza cora cordelia corey corinne cory courtney craig cristian cristina cristobal cruz crystal curtis
  cynthia cyril cyrus
  daisy dakota dale dalia damian damon dan dana daniel daniela danielle dante dario darren daryl dave david davide dawn dean
  deborah declan deepak delia delilah denis denise dennis derek desiderio desiree devin devon diana diane diego dimitri diogo
  dionisio dolores dominic dominique don donald donna donovan dora dorian doris dorothy douglas drew duarte dulce dylan
  earl ed edgar edith edmund edna eduard eduardo edward edwin eileen elaine eleanor elena eli elias elijah elisa elisabeth
  elise eliza elizabeth ella ellen ellie elliot elliott elodie eloise elsa elsie elvira emanuel emerson emil emilia emiliano
  emilio emily emma emmanuel emmett enrique enzo eric erica erik erika erin ernest ernesto esmeralda esperanza esteban
  estefania estela esther estrella ethan eugene eugenia eva evan evangelina evelyn everett ezra
  fabian fabiana fabio fabiola fabrice fatima federica federico felicia felipe felix fernanda fernando fidel finn fiona
  flavia flavio flora florence florencia florian frances francesc francesca francis francisco franco frank franklin
  franziska fred freddie frederick freja frida
  gabriel gabriela gabrielle gael gareth garrett gary gavin gemma genevieve george georgia georgina gerald geraldine gerard
  gerardo german gideon gilbert gilberto gina giovanna giovanni gisela giselle giulia giulio gladys glen glenn gloria gonzalo
  gordon grace graciela graham grant greg gregory greta gretchen griselda guadalupe guillermo gustavo guy gwen
  hailey haley hana hannah hans hao harold harper harrison harry haruto harvey hassan hayden hayley hazel heather hector
  helen helena heloise henri henrik henrique henry herman hernan hilary hilda hiroshi holly hope howard hugo humberto
  hunter hussein hyun
  ian ibrahim ida ignacio iker ilona imani ines inga ingrid irene iris irma isaac isabel isabela isabella isabelle isaias
  isidora ismael israel issac itzel ivan ivana ivonne izzy
  jace jack jackie jackson jacob jacqueline jada jade jaime jake jamal james jamie jan jana jane janet janice jasmine jason
  jasper javier jay jayden jean jeff jeffrey jenna jennifer jenny jens jeremy jerome jerry jessica jessie jesus jill
  jillian jim jimena jimmy jing jisoo jo joan joana joanna joao joaquin jocelyn joe joel joey johan johanna john johnny
  jonah jonas jonathan joon jordan jorge jose josefina joseph josephine josh joshua josiah josue joy joyce juan juana
  juanita judith judy jules julia julian juliana julianna julie julien juliet juliette julio julius june justin justina justine
  karen karim karina karl karla kasper kat kate katherine katharina kathleen kathryn katie katrina kavya kay kayla keiko keith
  kelly kelsey ken kendall kendra kenji kenneth kenny kent kerry kevin khalid kiara kieran kim kimberly kira kirsten klaus
  kristen kristin kristina kristine kyle kylee kylie kyra
  laia lana landon lara larissa larry lars laura lauren laurent lavinia lawrence layla lea leah leandro leila lena leo leon
  leonard leonardo leonel leonor leticia levi lewis liam liana lianne libby lidia lila lilia lilian liliana lily lin lina
  lincoln linda lindsay lindsey linnea lisa lissette liz liza lizbeth lloyd logan lola london lorena lorenzo lori loris
  louis louisa louise luc luca lucas lucia luciana luciano lucie lucille lucy luis luisa luke luna luz lydia lyle lynda lynn
  mabel macarena mackenzie maddox madeline madelyn madison maeve magdalena maggie magnus maia maisie maite maja malcolm malena
  malik mallory manuel manuela manon marc marcel marcela marcelo marcia marco marcos marcus margaret margarita margaux margo
  margot maria mariam mariana mariano maribel maricarmen marie mariela marilyn marina mario marion marisa marisol marissa
  mark markus marlene marlon marta martha martin martina marvin mary mason mateo matheus mathew mathilde matias matteo
  matthew matthias maura maureen maurice mauricio max maxim maximilian maximo maxwell maya mayra mckenzie meadow megan
  meghan mei melanie melina melinda melissa melody mercedes meredith mia micah michael michaela michel michele michelle
  miguel mikayla mike mikkel mila milagros milan miles milo min mina ming minho miranda mireia miriam mitchell moira moises
  molly monica monique montserrat morgan moritz morris moses mohamed mohammed muhammad muriel mya myles myra
  nadia nadine naima nancy naomi natalia natalie natasha nate nathan nathaniel neha neil nelson nerea nestor nevaeh nicholas
  nick nicolas nicole nikhil nikki niklas nikolai nina noa noah noel noelia noelle noemi nolan nora norma norman nour nova nuria
  octavio odette olaf olga oliver olivia omar ophelia oriana orlando oscar oskar osvaldo otis otto owen
  pablo paige paloma pamela paola paolo parker patricia patrick paul paula paulette pauline paulo pedro penelope penny perla
  perry peter petra peyton philip phillip phoebe pierre pilar piper polly pooja priscilla priya
  quentin quinn
  rachel rafael rafaela rahel rahul raimundo ralph ramiro ramon ramona randall randy raquel raul ravi ray raymond reagan
  rebecca rebekah regina reid remi ren renata renato rene renee reuben rex reyna ricardo richard ricky riley rita river
  robbie robert roberta roberto robin rocio rodney rodolfo rodrigo roger rohan roland roman romain romeo romina ronald
  ronan rory rosa rosalia rosalie rosario rose rosemary ross rowan roxana roy ruby ruben rudy rupert russell ruth ryan
  sabina sabine sabrina sadie sage sakura salma salvador sam samantha samir samira samuel sandra sandy sanjay santiago sara
  sarah sarai sasha saul savannah sawyer scarlett scott sean sebastian selena selma seo serena serenity sergio seth shane
  shannon shari sharon shaun shawn shea sheila shelby shelly sheri sherry shirley sienna sierra sigrid silvia simon simona
  simone skyler skylar sofia sol sonia sonya sophia sophie sora soren stacey stacy stanley stella stephan stephanie stephen
  steve steven stewart stuart sue summer susan susana suzanne sven sydney sylvia
  tabitha tadeo takashi talia tamara tammy tania tanya tara tariq tate tatiana taylor ted teddy teresa teri terra terry
  tess tessa thalia theo theodore theresa thiago thomas tia tiago tiffany tim timothy tina tobi tobias toby tomas tomasz
  tommy toni tony tonya tracey tracy travis trevor tricia trinity tristan troy tucker tyler tyson
  ulises uma uriel ursula
  valentina valentino valeria valerie vanessa vera veronica vicente victor victoria vikram viktor vilma vince vincent
  vinicius violet violeta virginia vitoria vivian viviana vivienne vladimir
  wade walter wanda warren wayne wei wendy wesley whitney wilbur will william willie willow wilson winston wyatt
  xander xavier ximena xin xiomara
  yael yan yasmin yasmine youssef yu yui yuki yussef yusuf yuto yvette yvonne
  zachary zack zain zaira zara zoe zoey zulema
`);

export const KNOWN_SURNAMES = toWordSet(`
  abbott abraham acosta adams adkins aguilar aguirre ahmed akhtar alberto albrecht alcala alexander alfaro ali allen almeida
  alonso altamirano alvarado alvarez amador andersen anderson andersson andrade andrews angulo antunes aragon arana araujo arce
  arellano arenas arias armstrong arnold arroyo arteaga ashford atkins atkinson austin avalos avila ayala
  babcock bach bailey baker baldwin ball ballard baltazar baptista barajas barbosa barclay barker barnes barnett barrera
  barreto barrett barrios barron barros barry bartlett barton bass bates bauer baxter bean beard beasley beaumont beck becker
  beltran benitez bennett benson bentley berg berger bergman bergstrom bernal bernard bertrand best bianchi bishop black
  blackburn blackwell blair blake blanco blevins bloom boateng bohm bolivar bolton bond bonilla bonnet boone booth borg
  borges bosch boucher bowen bower bowers bowman boyd boyle bradford bradley bradshaw brady branch brandon braun bravo brennan
  brewer bridges briggs bright brito brock brooks brown browning bruce bruno bryan bryant buchanan buck buckley bueno bui
  bullock burch burgess burke burnett burns burton bush bustamante butcher butler byers byrne
  caballero cabrera caceres cadena calderon caldwell calhoun callahan camacho camargo cameron campbell campos cano cantu cao
  cardenas cardoso carey carlson carmona carpenter carr carrillo carroll carter cartwright carvalho casanova casas casey
  castaneda castellanos castillo castro catalan cavazos ceballos cedeno cervantes chacon chambers chan chandler chang chapman
  charles chase chavez chen cheung chiang cho choi christensen christian christiansen chung church clark clarke clay clayton
  clements cleveland clifton cline cobb cochran coffey cohen cole coleman collier collins colombo colon compton conley conner
  connolly connor conrad conti contreras cook cooke cooper copeland cordoba cordova cornejo correa cortes cortez costa costello
  cote cotton couto covarrubias cowan cox coyle craig crane crawford crespo cross crowley cruz cuevas cummings cunningham curry curtis
  dahl dalton dang daniel daniels davenport david davidson davies davila davis dawson day dean dejesus delacruz delgado deluca
  dennis denton desai devlin diaz dickens dickinson dietrich dillon dixon doan dodson doe doherty dominguez donaldson donovan
  dorsey douglas downey doyle drake draper duarte dubois dudley duffy duke duncan dunlap dunn dupont duran durand durham dutta duval dyer
  eaton ebert echavarria edwards egan ehlers elliott ellis ellison emerson emery engel england english enriquez epstein erickson
  eriksson escalante escobar esparza espinal espinoza esposito esquivel estrada estrella evans everett ewing
  faber fagan falcon falk faria farrell faulkner fawcett feeney felix feng fenton ferguson fernandes fernandez ferrer ferrari
  ferreira ferris fields figueroa finch fischer fisher fitzgerald fitzpatrick fleming fletcher flores flowers flynn foley fong
  fonseca fontaine ford foreman forrest foster fournier fowler fox francis franco frank franklin fraser frazier frederick freeman
  french frey fritz frost fry fuentes fuller fulton
  gabriel gaillard gaines galan gale galindo gallagher gallardo gallego gallo galloway galvan galvez gamboa gao garcia gardner
  garner garrett garrison garza gaspar gates gauthier george gerald gerard gibbs gibson gil gilbert giles gill gillespie gilliam
  gilmore gimenez girard giordano glass glenn glover godinez godoy goebel goldberg golden goldman goldstein gomes gomez gonzales
  gonzalez good goodman goodwin gordon gore gorman gough gould graf graham granados grant graves gray grayson greco green greene
  greenwood greer gregory griffin griffith grimes grimm gross guerra guerrero guevara guillen guimaraes gunn gupta gutierrez guzman
  haas hahn haines hale haley hall halloran hamilton hammond hampton han hancock hanley hanna hannah hansen hanson hardin harding
  hardy harper harrell harrington harris harrison hart hartman hartmann harvey hasan hassan hastings hatcher hatfield hawkins
  hawthorne hayes haynes hays head healy heath hebert hegarty heinrich heller henderson hendricks hendrix henry hensley henson
  herbert heredia herman hermann hernandez herrera herring hess hewitt hickey hickman hicks hidalgo higgins hill hilton hines
  hinton ho hoang hobbs hodge hodges hoffman hoffmann hogan holbrook holden holder holland holloway holm holmes holt hong hood
  hooker hooper hoover hopkins horn horne horowitz horton horvath houston howard howe howell hoyle hu huang hubbard huber hudson
  huerta huff huffman hughes hull humphrey hunt hunter hurley hurst hurtado hussein hutchinson hwang hyde
  ibarra ibrahim iglesias ingram inman irvine irving irwin isaac isaacs ishikawa islam ismail ito ivanov izaguirre
  jackson jacobs jacobsen jacobson jaeger jaimes james jamison jang jansen janssen jaquez jara jaramillo jarvis jefferson
  jenkins jennings jensen jimenez johansen johansson john johns johnson johnston jones jordan jorgensen joseph joyce juarez judd jung
  kaiser kaminski kane kang kaplan kapoor karlsson katz kaufman kaufmann kaur kavanagh kay keane kearney keating keefe keegan keene
  keith keller kelley kellogg kelly kemp kendall kennedy kenny kent kerr kessler key keys khan kidd kiefer kim kimball king
  kingsley kirby kirk kirkland kirkpatrick klein kline knapp knight knowles knox knudsen koch koehler koenig kohler kolb kong
  konrad koo korhonen kovacs kowalski kraft kramer kraus krebs krieger krueger kruger kuhn kulkarni kumar kunz kurian kurtz kwon kyle
  laborde lacey lacroix lagos lai laird lam lambert lancaster landis landon lane lang lange langley lara larkin larsen larsson
  latham lau laurent lavigne law lawler lawrence laws lawson layton lazaro le leach leal lear leblanc leclerc ledesma lee
  lefebvre lehmann leigh leiva lemay lemos lenz leon leonard leone lerma leroy lester leung levy lewis li liang liao lilley lim
  lima lin lincoln lind lindberg lindholm lindqvist lindsay lindsey link linton lister little liu livingston lloyd lo lobo locke
  lockhart lockwood logan lombardi lombardo london long longoria loomis lopes lopez lord lorenzo lott louis love lovelace lovell
  lowe lowery lowry lozano lu lucas lucero luciano ludwig lugo luis lukas luke luna lund lundgren lundqvist lutz ly lynch lyon lyons
  ma macdonald mace macias mack mackay mackenzie mackey maclean macleod maddox madera madigan madrid madrigal madsen maeda magana
  magee maguire maher mahon mahoney maier maldonado malik mallory malone maloney mancini mann manning mansfield mansour manuel
  manzano marcus mares marin marino markov marks marquez marquis marrero marsh marshall martel martens martin martinez martins
  mason massey masters mata mateo mathews mathias mathis matos matson matthews matthias mattson maurer maxwell may mayer mayfield
  maynard mayo mays mcbride mccall mccann mccarthy mccarty mcclain mcclure mcconnell mccormick mccoy mccullough mcdaniel mcdonald
  mcdowell mcelroy mcfadden mcfarland mcgee mcgill mcginnis mcgrath mcguire mcintosh mcintyre mckay mckee mckenna mckenzie mckinley
  mckinney mcknight mclaughlin mclean mcleod mcmahon mcmillan mcmullen mcnally mcnamara mcneil mcpherson mcqueen mcrae meadows
  medeiros medina medrano meek mehta meier mejia melendez melo melton mendes mendez mendoza mercado mercer meredith merino merrill
  merritt mesa messina metcalf metzger meyer meyers michael michaels michel middleton milan miles miller mills milne milton min
  miranda mireles mitchell moeller moffett mohamed mohammed molina moller monahan monroe montalvo montana monteiro montenegro
  montero montes montgomery montoya moody moon moore mora morales moran moreau moreira morel moreno morgan mori morin moritz
  morley morris morrison morrow morse mortensen morton moser moses mosley moss mota mott moya moyer mueller muir mulder muller
  mulligan mullins munoz murillo murphy murray myers myles
  nair nakamura nance napier narvaez nash nathan navarrete navarro nayak naylor neal neff neil neill nelson nesbitt neumann
  neville newman newton ng ngo nguyen nicholas nicholls nichols nicholson nielsen niemann nieto nilsson nixon noble nobles
  noel nogueira nolan nolte noonan nordstrom norman norris north norton novak novoa nowak noyce nunez nunley nunn nutt nye
  oakley oates obrien ocampo ocasio ochoa oconnell oconnor odell odom odonnell ogden oh ohara ohashi okonkwo okoro oliver olivera
  olivares oliveira oliveros olsen olson olsson omara oneal oneil oneill ontiveros orourke orozco orr ortega ortiz osborn osborne
  osgood osorio oswald otero ott otto overton owen owens ozuna
  pabst pace pacheco packard padilla page paige paine painter palacio palacios palma palmer palomino pan pandey pang paquette
  pardo paredes parent parham paris park parker parks parra parrish parsons pascal pascual passmore pastor patel paterson
  patino patrick patterson patton paul paulsen paulson pavlov paxton payne paz peacock pearce pearl pearson peck pedersen
  pedrosa peel peirce pelaez pellegrini pelletier pena pence pendleton pennington peralta perdomo perea pereira peres perez
  perkins perry persson peter peters petersen peterson petit petrov petty peyton pfeffer pfeiffer pham phelps philips phillips
  picard pickens pickering pickett pierce pierre pike pimentel pina pineda pinheiro pino pinto piper pires pitts plato platt
  plummer poe polanco polk pollard pollock polo ponce pool poole poor pope popov porter portillo posey post potter potts poulin
  pound powell power powers prado pratt preston price prichard priest prince pringle prior pritchard proctor proulx pruitt pugh
  pujol pulido pullen purcell purvis putnam
  quach qualls quan queen quesada quezada quick quigley quinn quintana quintanilla quintero quiroga quiroz
  rabinowitz radcliffe rader rafferty ragland rahman rahn rainer raines rainey raj raleigh ralph ralston ramirez ramos ramsey
  randall randolph rangel rankin ransom rao rapp rascon rasmussen ratcliff ratliff rau rauch rawlings rawlins rawls ray raymond
  rayner rea read reagan reardon reaves rector reddy redman redmond reece reed reeder rees reese reeves regan reich reichert
  reid reilly reimer reinhard reinhardt reis reiser reiter remington renard rendon renaud renner reno resendez reuter revell
  reyes reyna reynolds rhodes ribeiro ricci rice rich richard richards richardson richmond richter ricker ricketson ricks riddle
  rider ridgeway ridley rieck riedel rieger rigby riggins riggs riley rinaldi rinehart ring rios ritchie ritter riva rivas
  rivera rivero rivers rizzo roach roark robb robbins roberson roberts robertson robeson robinson robles robson rocha roche
  rock rockwell rodas roden roderick rodgers rodman rodrigues rodriguez roe roeder rogers rohde rohr rojas roland roldan
  rollins roman romano romero romo ronan roney rooney root roper roque rosa rosado rosales rosario roscoe rose rosen rosenberg
  rosenthal ross rossi rota roth rothman rothstein rouse rousseau roux rowan rowe rowland rowley roy royal royce ruano rubin
  rubio rucker rudd rudolph ruffin ruggiero ruhl ruiz rule rummel runyon rupert rupp rush rushing russ russell russo rust ruth
  rutherford rutledge rutter ryan ryder
  saad saavedra sabatino sackett sadler saenz saez safford sage sager sahota sainz saito saiz salas salazar salcedo saldana
  salerno sales salgado salinas salisbury salmon salomon salter salvador samaniego sampson sams samson samuel samuels sanabria
  sanchez sandberg sanders sanderson sandoval sands sandstrom sanford santana santiago santoro santos sanz sapp sargent sato
  saucedo sauer saunders savage savino sawicki sawyer saxon sayers saylor sayre scales scanlan scanlon scarborough schaefer
  schaeffer schafer schaffer schaller schatz schell schenk scherer schiller schilling schindler schlegel schleicher schmidt
  schmitt schmitz schneider schnell schober schofield scholl scholz schott schrader schramm schreck schreiber schreiner schroder
  schroeder schubert schuck schueler schuh schuler schulte schultz schulz schumacher schuman schumann schuster schutt schutz
  schwartz schwarz schweitzer schweizer scott scoville scriven scruggs scully seagrave seal seamans searcy searle sears seaver
  seay sebastian secor sedgwick seeger seeley seibert seidel seifert seiler selby self sell sellers sells selman semple sena
  sengupta senn seo sequeira serafin serna serra serrano service sessions setzer severn severson sevier sevilla seward sewell
  sexton seymour shackleford shafer shaffer shah shaikh shakir shanahan shanks shannon shapiro sharma sharp sharpe shaver shaw
  shay shea shear shearer sheehan sheehy sheets sheffield shelby sheldon shell shelley shelton shepard shepherd sheppard sheridan
  sherman sherrill sherwin sherwood shields shimizu shin shine shipley shipman shipp shirley shively shoemaker shore shores
  short shorter shotwell shoup showalter shreve shriver shrum shubert shuler shull shulman shultz shumaker shuman shumate shupe
  shuster shutt shuttleworth sibley sickles sidhu siegel siemens sierra sigler sikora silberman silva silveira silver silverman
  silvers silverstein sim simard simmons simms simon simone simons simonson simpson sims sinclair singh singleton sisk sisson
  sivak skaggs skeens skelton skidmore skinner skipwith slack slade slagle slater slatton slaughter slayton sledge sleeper
  slichter sloan slocum slone small smalley smallwood smart smiley smith smithson smoot smothers smyth smythe snapp snead
  sneed snell snelling snider snipes snodgrass snow snowden snyder soares sobel sobolewski soderberg sohl solano solberg soler
  solis solomon somers somerville sommer sommers song soper soriano sorrell sosa soto soule sousa south southard southern
  souza sowa sowell sowers spain spangler spann sparks sparrow spaulding spear spears speck speed speer speight spellman spence
  spencer sperling sperry spicer spiegel spiers spiker spillers spillman spina spinelli spinks spire spires spitzer spivey
  spooner sprague spratt spriggs spring springer sprinkle sproul spruill spurgeon spurlock squire squires stacey stack stacks
  stacy stafford stage stagg staggs stahl staley stalker stallings stallworth stamper stanfield stanford stang stangel stanley
  stansberry stanton staples stapleton stark starkey starks starling starnes starr stauffer steadman stearns stedman steel
  steele steen steffens steger stein steinbach steinberg steiner steinhauer steinman steinmetz stella steller stenberg stengel
  stephan stephens stephenson sterling stern sterns stetson stevens stevenson steward stewart stickney stidham stiefel stiles
  still stillman stillwell stilwell stine stinson stivers stock stockdale stocker stockman stockton stoddard stokes stoll
  stoltz stolz stone stoneman stoner storey storm storms story stotts stoudt stouffer stout stovall stover stow stowe stowers
  strachan strader strahan strain strand strange strasser stratton straub straus strauss straw strickland stringer strobel
  stroh strom strong strother stroud stroup strouse strout stuart stubbs stuckey studebaker stultz stumbo stump sturgill
  sturgis sturm stutzman suarez sublett sudduth suess sugden suggs suh sullivan summerlin summers summerville sumner sumrall
  sun sundberg sutton svensson swafford swain swan swann swanson swart swartz swearingen sweat sweeney sweeny sweet sweetman
  swenson swift swiger swindell swink swinney swisher switzer swope sykes sylvester symes symonds szabo szymanski
  tabb taber tabor tacker tackett taft taggart tait takahashi talbert talbot talbott tallent talley tallman tamayo tan tanaka
  tang tanner tapia tapp tapper tarbell tarbox tarlton tarr tarrant tart tarver tash tasker tate tatum taub tauber taylor
  teague teal teel teeter teixeira tellez temple templeton tenney tennant tennyson teran terrace terrell terry test tew
  thacker tharp thatcher thayer theis theisen theobald theriault theriot therrien thibault thibodeau thiel thiele thielen thomas
  thomason thompkins thompson thomsen thomson thorn thornburg thornhill thornton thorp thorpe thrash thrasher threadgill thrift
  throckmorton thrower thurman thurston tibbetts tibbits tibbs tice ticknor tidwell tierney tiffany tighe tilden tilley tillman
  tillotson tilson tilton timberlake timm timmons timms tindall tingle tinker tinkle tinney tinsley tipton tisdale tittle
  tobias tobin todd tolan toledo toliver tolliver tolson tom toman tomas tomkins tomlinson tompkins toner toney tong tonkin
  toole tooley toombs toomey topp topper torbert torrence torres torrey torrez toth totten toussaint towers towle towne
  towner towns townsend tracey tracy trahan trail trainer trainor trammell tran trapp trasher trask traub traver travers
  traverse travis traynor treadway treadwell treat trejo tremblay trent trevino trice trickett trigger trimble triplett
  tripp trott trotter trout troutman trowbridge troxell troy troyer true truesdale truitt trujillo trull trumble trumbull
  trump truscott trussell tryon tsai tsang tseng tsui tu tucker tudor tufts tuggle tullis tully tung tupper turcotte turk
  turley turnage turnbull turner turnipseed turpin tuttle tweed tweedy twigg twining twist twohig tye tyler tyndall tyner tyree tyrrell tyson
  uhler uhl ulibarri ullman ulloa ullrich ulmer ulrich underhill underwood unger unruh upchurch upham upshaw upton urban uribe urquhart urrutia usher ussery utley
  vail vaillancourt valadez valdes valdez valdivia valencia valenti valentine valenzuela valerio valles valley van vance
  vanderbilt vanderpool vandiver vandyke vang vanhorn vanmeter vann vannoy vansickle vanwinkle varela varga vargas varner
  varney vasquez vass vaughan vaughn vaught vavra vazquez veach veal veale veasey veatch vedder vega veiga vela velasco
  velasquez velazquez velez vella venable ventura vera verdugo vergara verma vermeulen vernon verrill vest vestergaard vickers
  vickery victor vidal vidrine vieira viggiano vigil vignola vila vilar villa villagomez villalobos villalpando villanueva
  villarreal villasenor villegas villela vincent vinci vine viner vines vining vinson violette virgin visser vitale vogel
  vogt voigt volk volkov vollmer von vos voss vu
  wachter waddell wade wadsworth waggoner wagner wagoner wahl wait waite wakefield walden waldo waldron waldrop wales walk
  walker wall wallace wallen waller wallin walling wallis walls walsh walter walters walthall walther walton waltz wampler wang
  wanner ward warden ware warfield waring warner warnock warr warren warrick warriner warwick washburn washington wasser
  wasserman watanabe waterhouse waterman waters watford watkins watley watson watt watters watts waugh way wayland wayman wayne
  weakley wear weatherby weatherly weathers weaver webb webber weber webster weddell wedge weed weekley weeks weems wegener
  wegner wehr weibel weidman weidner weigel weil weiler weimar weimer weinberg weiner weinstein weir weis weise weiser weisman
  weiss weisz welch weld weldon welker weller wellington wellman wells welsh weltman welton wendel wendell wendt wenger wenner
  wentworth wentz wenzel werner wertz wesley wessel wessels west westbrook westcott wester westerman western westfall westlake
  weston westphal westwood wetherell wetmore wetzel weyer whalen whaley wharton whatley wheat wheatley wheaton wheeler wheelock
  whelan whetstone whipple whitaker whitcomb white whitehead whitehurst whitelaw whiteley whiteman whiteside whitfield whiting
  whitley whitlock whitlow whitman whitmire whitmore whitney whitt whittaker whittemore whitten whittington whittle whitworth
  whorley whyte wible wick wicker wickham wickline wickman wicks wideman widener widman widmer wiebe wiedemann wiederhold wiegand
  wieland wiener wier wiese wieser wiggins wight wilber wilbur wilburn wilcox wild wilde wilder wildman wiles wiley wilford
  wilhelm wilhite wilhoit wilk wilke wilken wilkens wilkerson wilkes wilkey wilkie wilkins wilkinson wilks will willard willcox
  willett willey williams williamson williford willingham willis willison willits willoughby wills willson wilmot wilmoth
  wilson wilt wilton wiltshire wimberly wimmer wimsatt winans winburn winchell winchester wind windham wine winegar winfield
  winfrey wing wingate winger wingfield wingo wininger wink winkle winkler winn winner winship winslow winstead winston winter
  winters winthrop winton wirt wirth wisdom wise wiseman wishart wisner wisniewski witherow withers witherspoon withrow
  witkowski witmer witt witten witter wittig wittman witts wixom wobig wofford wolf wolfe wolff wolfson wolk woll woller
  wolters womack womble won wong wood woodall woodard woodburn woodbury woodcock wooden woodford woodhouse woodley woodman
  woodruff woods woodside woodson woodward woodworth woody woolard wooldridge woolery wooley woolfolk woolford woolley
  woolridge woolsey woon wooten wooton wootton word worden wordsworth work workman works worley wormley worrall worrell
  worsham worth worthen worthington worthy wortman wotherspoon wozniak wratten wray wren wright wrigley wrobel wroten wyant
  wyatt wyche wyckoff wylie wyllie wyman wynn wynne wyse wysocki
  xavier xu xue
  yaeger yager yahnke yancey yancy yanez yang yankee yarber yarborough yarbrough yard yardley yarnall yarnell yates yau yaw
  ybarra yeager yeakley yearby yearwood yeast yeates yeatman yeats yee yeh yen yeo yeoman yeomans yerger yerkes yetter yeung
  yim yin yingling yocom yocum yoder yohe yohn yon yonker yonkers yoo yoon york yorke yost youmans young youngblood younger
  youngman yount yow yowell yu yuan yue yuen yukon yun yung yurkovich yusko
  zabala zabriskie zach zacharias zachary zack zagorski zahler zahn zahner zaid zajac zajicek zak zakrzewski zaldivar
  zaleski zalewski zambrano zamora zander zang zank zanoni zapata zapp zappa zarate zaremba zaragoza zavala zawadzki zayas
  zdunek zeigler zeiler zeiser zeitz zeleznik zeller zellner zelaya zeman zemke zempel zenger zenker zeno zepeda zerbe zern
  zerr ziegler zielinski ziemann ziemba ziemer zier zieske zillman zima zimmer zimmerer zimmerman zimmermann zinc zink zinke
  zinn zipp zipfel zirbel zirkle zito zobel zoller zollinger zook zorn zuber zucker zuckerman zuehlke zuidema zukas zukowski
  zullo zumwalt zuniga zurawski zurita zwicker zwingli zwirner zylstra
`);

export const SURNAME_PARTICLES = toWordSet(`
  de del la las los van von der den di da dos das du le el al ben ibn st
`);

export const ROLE_AND_SYSTEM_LOCAL_PARTS = toWordSet(`
  admin administrator info support help hello hi hey contact sales billing accounts finance noreply no-reply donotreply
  do-not-reply team office hr jobs careers recruiting talent press media legal privacy security abuse postmaster webmaster
  hostmaster root test testing demo user guest mail email inbox newsletter notifications alerts bot dev ops devops tech it
  api app civy founder ceo cto cfo coo owner manager service services customer customers client clients feedback marketing
  growth product design engineering studio agency hola contacto soporte ventas billingops sysadmin mailerdaemon mailer-daemon
`);

export const HANDLE_AND_SLANG_WORDS = toWordSet(`
  bestia labestia diablo demon killer slayer sniper gamer player master lord dark shadow ghost ninja dragon shark viper
  cobra reaper phantom cyber neon pixel glitch crypto hacker coder pro vip official real boss god beast savage crazy mad
  wild evil noob troll meme pirate viking knight wizard witch vampire zombie alien robot monster lol lmao rofl wtf omg yolo
  swag lit fire ice storm thunder flame blaze smoke weed kush stoner drunk party club dj mc rap metal punk goth emo anime
  otaku weeb chan kun sama senpai xd uwu owo xxx xx the its iam im mr mrs ms soy tu mi elc yt tv gg hd hq babe baby
  sexy hot cool super mega ultra hyper turbo epic legend hero zero bro dude guy chick lover hater freak nerd geek cat dog
  kitty puppy bear panda fox bunny duck frog monkey auto qwerty asdf asdfgh qwertyuiop zxcvbn
`);

export const PROFANITY_ROOTS: readonly string[] = [
  "fuck", "fuk", "fck", "fucc", "motherfuck", "shit", "sh1t", "bullshit", "shithead",
  "cocklick", "cocksuck", "cockhead", "cockbag", "cockface", "c0ck",
  "dickhead", "dickface", "dickless", "dickwad", "suckdick", "bigdick", "d1ck",
  "licker", "sucker", "pussy", "cunt", "bitch", "btch", "whore", "slut", "bastard",
  "asshole", "arsehole", "asshat", "asslick", "dumbass", "jackass", "fatass", "badass", "smartass",
  "milf", "porn", "pr0n", "hentai", "boob", "tits", "titty", "titjob",
  "penis", "vagina", "dildo", "blowjob", "handjob", "rimjob", "footjob", "jerkoff",
  "jizz", "cumshot", "cumslut", "orgasm", "horny", "rapist", "pedo", "pedophil",
  "nazi", "hitler", "faggot", "nigger", "nigga", "retard", "chink", "kike", "tranny",
  "putita", "putamadre", "hijoputa", "hijodeputa", "mierda", "comemierda", "pendej",
  "cabron", "chinga", "verga", "chupaverga", "chupapija", "culero", "marica", "maricon",
  "gilipollas", "capullo", "carajo", "huevon", "boludo", "pelotudo", "conchetumare",
  "mamada", "mamon", "pajero", "ojete", "tetas", "prostitut",
  "putain", "salope", "connard", "encule", "scheisse", "arschloch", "fotze", "hurensohn",
  "caralho", "buceta", "vaffanculo", "puttana", "stronzo",
];

export const PROFANITY_EXACT_TOKENS = toWordSet(`
  ass arse cock dick tit tits sex hoe ho cum fag kkk wtf stfu milf bdsm kys
  fuk suk dik cok pus anal anus rape puta puto pija pito polla cono culo zorra
  perra forro concha merde cazzo
`);
