// Example sentences for the Sentence builder. Tiles are separated by '/'; a kanji run is followed by its
// reading in brackets: 食(た)べます, 朝(あさ)ご飯(はん). Line: tiles|English
'use strict';

const SENTENCES = (() => {
  const RAW = `
私(わたし)/は/学生(がくせい)/です|I am a student
これ/は/私(わたし)/の/本(ほん)/です|this is my book
それ/は/何(なん)/です/か|what is that?
トイレ/は/どこ/です/か|where is the toilet?
駅(えき)/は/あそこ/です|the station is over there
毎日(まいにち)/日本語(にほんご)/を/勉強(べんきょう)/します|I study Japanese every day
朝(あさ)ご飯(はん)/を/食(た)べました|I ate breakfast
水(みず)/を/飲(の)みます|I drink water
コーヒー/を/ください|coffee, please
明日(あした)/東京(とうきょう)/に/行(い)きます|I'm going to Tokyo tomorrow
昨日(きのう)/友達(ともだち)/に/会(あ)いました|I met a friend yesterday
今日(きょう)/は/暑(あつ)い/です/ね|it's hot today, isn't it?
この/ラーメン/は/美味(おい)しい/です|this ramen is delicious
猫(ねこ)/が/好(す)き/です|I like cats
私(わたし)/の/名前(なまえ)/は/田中(たなか)/です|my name is Tanaka
日本語(にほんご)/が/少(すこ)し/分(わ)かります|I understand a little Japanese
英語(えいご)/を/話(はな)せます/か|can you speak English?
もう/一度(いちど)/お願(ねが)いします|once more, please
ゆっくり/話(はな)して/ください|please speak slowly
これ/は/いくら/です/か|how much is this?
カード/で/払(はら)えます/か|can I pay by card?
袋(ふくろ)/は/いりません|I don't need a bag
見(み)ている/だけ/です|I'm just looking
お会計(かいけい)/お願(ねが)い/します|the bill, please
水(みず)/を/ください|water, please
二人(ふたり)/です/お願(ねが)いします|two people, please
予約(よやく)/して/います|I have a reservation
おすすめ/は/何(なん)/です/か|what do you recommend?
これ/に/します|I'll have this
会社(かいしゃ)/で/働(はたら)いて/います|I work at a company
会議(かいぎ)/は/三時(さんじ)/から/です|the meeting is from three o'clock
仕事(しごと)/が/忙(いそが)しい/です|work is busy
今日(きょう)/は/残業(ざんぎょう)/します|I'm working overtime today
明日(あした)/は/休(やす)み/です|tomorrow is a day off
一緒(いっしょ)/に/映画(えいが)/を/見(み)ません/か|would you like to watch a movie together?
週末(しゅうまつ)/デート/しません/か|would you like to go on a date this weekend?
笑顔(えがお)/が/素敵(すてき)/です/ね|you have a lovely smile
また/会(あ)いたい/です|I want to see you again
連絡先(れんらくさき)/を/教(おし)えて/ください|please tell me your contact details
電車(でんしゃ)/で/会社(かいしゃ)/に/行(い)きます|I go to the company by train
この/電車(でんしゃ)/は/新宿(しんじゅく)/に/行(い)きます/か|does this train go to Shinjuku?
空港(くうこう)/まで/タクシー/で/行(い)きます|I'll go to the airport by taxi
道(みち)/に/迷(まよ)いました|I got lost
写真(しゃしん)/を/撮(と)って/もらえます/か|could you take a photo for me?
右(みぎ)/に/曲(ま)がって/ください|please turn right
まっすぐ/行(い)って/ください|please go straight
駅(えき)/は/近(ちか)い/です/か|is the station near?
頭(あたま)/が/痛(いた)い/です|I have a headache
熱(ねつ)/が/あります|I have a fever
救急車(きゅうきゅうしゃ)/を/呼(よ)んで/ください|please call an ambulance
大丈夫(だいじょうぶ)/です/か|are you okay?
財布(さいふ)/を/なくしました|I lost my wallet
どこ/から/来(き)ました/か|where are you from?
趣味(しゅみ)/は/何(なん)/です/か|what is your hobby?
私(わたし)/の/趣味(しゅみ)/は/読書(どくしょ)/です|my hobby is reading
音楽(おんがく)/を/聞(き)く/の/が/好(す)き/です|I like listening to music
週末(しゅうまつ)/は/何(なに)/を/しました/か|what did you do at the weekend?
天気(てんき)/が/いい/です/ね|nice weather, isn't it?
雨(あめ)/が/降(ふ)って/います|it's raining
今(いま)/何時(なんじ)/です/か|what time is it now?
七時(しちじ)/に/起(お)きます|I get up at seven
十一時(じゅういちじ)/に/寝(ね)ます|I go to bed at eleven
毎朝(まいあさ)/シャワー/を/浴(あ)びます|I take a shower every morning
毎晩(まいばん)/歯(は)/を/磨(みが)きます|I brush my teeth every night
晩(ばん)ご飯(はん)/を/作(つく)ります|I make dinner
部屋(へや)/を/掃除(そうじ)/します|I clean my room
お腹(なか)/が/空(す)きました|I'm hungry
今日(きょう)/は/とても/疲(つか)れました|I'm very tired today
家族(かぞく)/は/四人(よにん)/です|there are four people in my family
兄(あに)/が/一人(ひとり)/います|I have one older brother
父(ちち)/は/医者(いしゃ)/です|my father is a doctor
母(はは)/は/料理(りょうり)/が/上手(じょうず)/です|my mother is good at cooking
この/本(ほん)/は/面白(おもしろ)い/です|this book is interesting
日本(にほん)/の/文化(ぶんか)/が/好(す)き/です|I like Japanese culture
桜(さくら)/が/とても/綺麗(きれい)/です|the cherry blossoms are very beautiful
お寺(てら)/と/神社(じんじゃ)/に/行(い)きました|I went to a temple and a shrine
温泉(おんせん)/に/入(はい)りたい/です|I want to go in a hot spring
靴(くつ)/を/脱(ぬ)いで/ください|please take off your shoes
スマホ/の/電池(でんち)/が/切(き)れました|my phone battery died
ワイファイ/の/パスワード/は/何(なん)/です/か|what is the wifi password?
写真(しゃしん)/を/送(おく)ります|I'll send a photo
今(いま)/どこ/に/います/か|where are you now?
ちょっと/遅(おく)れます|I'll be a little late
駅(えき)/に/着(つ)きました|I arrived at the station
家賃(やちん)/は/いくら/です/か|how much is the rent?
来月(らいげつ)/引(ひ)っ越(こ)します|I'm moving house next month
ゴミ/の/日(ひ)/は/月曜日(げつようび)/です|rubbish day is Monday
冷蔵庫(れいぞうこ)/に/牛乳(ぎゅうにゅう)/が/あります|there is milk in the fridge
野菜(やさい)/を/切(き)って/ください|please cut the vegetables
卵(たまご)/を/三(みっ)つ/買(か)いました|I bought three eggs
この/料理(りょうり)/は/辛(から)い/です|this dish is spicy
少々(しょうしょう)/お待(ま)ち/ください|please wait a moment
申(もう)し訳(わけ)/ありません|I'm very sorry
よろしく/お願(ねが)い/します|nice to meet you; I look forward to working with you
映画館(えいがかん)/で/映画(えいが)/を/見(み)ました|I watched a movie at the cinema
一緒(いっしょ)/に/カラオケ/に/行(い)こう|let's go to karaoke together
サッカー/の/試合(しあい)/を/見(み)ます|I watch soccer matches
毎週(まいしゅう)/ジム/に/行(い)きます|I go to the gym every week
ギター/を/弾(ひ)きます|I play the guitar
漫画(まんが)/を/読(よ)む/の/が/好(す)き/です|I like reading manga
とても/嬉(うれ)しい/です|I'm very happy
本当(ほんとう)/に/びっくり/しました|I was really surprised
心配(しんぱい)/しないで/ください|please don't worry
来年(らいねん)/日本(にほん)/に/行(い)きたい/です|I want to go to Japan next year
日本(にほん)/は/初(はじ)めて/です|it's my first time in Japan
この/町(まち)/は/静(しず)か/です|this town is quiet
図書館(としょかん)/で/本(ほん)/を/借(か)りました|I borrowed a book at the library
先生(せんせい)/に/質問(しつもん)/が/あります|I have a question for the teacher
宿題(しゅくだい)/を/忘(わす)れました|I forgot my homework
漢字(かんじ)/は/難(むずか)しい/です|kanji are difficult
一番(いちばん)/好(す)きな/食(た)べ物(もの)/は/寿司(すし)/です|my favourite food is sushi
新(あたら)しい/靴(くつ)/が/欲(ほ)しい/です|I want new shoes
この/服(ふく)/を/試着(しちゃく)/しても/いい/です/か|may I try on these clothes?
もっと/安(やす)い/の/は/あります/か|do you have a cheaper one?
銀行(ぎんこう)/は/何時(なんじ)/まで/です/か|until what time is the bank open?
郵便局(ゆうびんきょく)/は/どこ/です/か|where is the post office?
バス停(てい)/は/この/近(ちか)く/です/か|is the bus stop near here?
私(わたし)/も/行(い)きたい/です|I want to go too
彼女(かのじょ)/は/優(やさ)しい/です|she is kind
彼(かれ)/は/背(せ)/が/高(たか)い/です|he is tall
子供(こども)/が/公園(こうえん)/で/遊(あそ)んで/います|children are playing in the park
鳥(とり)/が/空(そら)/を/飛(と)んで/います|a bird is flying in the sky
去年(きょねん)/山(やま)/に/登(のぼ)りました|I climbed a mountain last year
海(うみ)/で/泳(およ)ぎました|I swam in the sea
母(はは)/に/手紙(てがみ)/を/書(か)きます|I write a letter to my mother
毎朝(まいあさ)/新聞(しんぶん)/を/読(よ)みます|I read the newspaper every morning
車(くるま)/を/運転(うんてん)/します|I drive a car
自転車(じてんしゃ)/で/学校(がっこう)/に/行(い)きます|I go to school by bicycle
窓(まど)/を/開(あ)けて/ください|please open the window
ドア/を/閉(し)めて/ください|please close the door
電気(でんき)/を/消(け)して/ください|please turn off the light
ちょっと/待(ま)って/ください|please wait a moment
何(なに)/か/飲(の)みます/か|would you like something to drink?
みんな/で/乾杯(かんぱい)/しましょう|let's all make a toast
この/店(みせ)/は/何時(なんじ)/に/開(あ)きます/か|what time does this shop open?
お土産(みやげ)/を/買(か)いたい/です|I want to buy souvenirs
ホテル/を/予約(よやく)/しました|I booked a hotel
新幹線(しんかんせん)/で/大阪(おおさか)/に/行(い)きます|I'll go to Osaka by bullet train
上司(じょうし)/に/相談(そうだん)/します|I'll consult my boss
締(し)め切(き)り/は/金曜日(きんようび)/です|the deadline is Friday
薬(くすり)/を/飲(の)んで/ください|please take the medicine
病院(びょういん)/に/行(い)った/ほう/が/いい/です|you should go to the hospital
`;
  const KANJI_RUN = /([一-鿿々]+)\(([^)]+)\)/g;
  return RAW.trim().split('\n').map(line => {
    const [tilesRaw, en] = line.split('|');
    const tiles = tilesRaw.split('/').map(t => ({ text: t.replace(KANJI_RUN, '$1'), kana: t.replace(KANJI_RUN, '$2') }));
    return { tiles, en, text: tiles.map(t => t.text).join(''), kana: tiles.map(t => t.kana).join('') };
  });
})();
