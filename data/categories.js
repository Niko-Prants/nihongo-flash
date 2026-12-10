// Topic decks. Same line format as data/words.js: kanji|kana|meaning[|romaji] or kana|meaning[|romaji].
// A line that is already in the tier list uses that word (same card, same progress).
// Phrases get a spaced romaji so it reads naturally; answers are checked with spaces ignored.
'use strict';

const CATEGORIES = (() => {
  const LIST = [
    { id: 'c-daily', title: 'Daily life', jp: '生活', words: `
起きる|おきる|to wake up; to get up
寝る|ねる|to sleep; to go to bed
朝ご飯|あさごはん|breakfast
昼ご飯|ひるごはん|lunch
晩ご飯|ばんごはん|dinner
歯を磨く|はをみがく|to brush one's teeth|ha o migaku
顔を洗う|かおをあらう|to wash one's face|kao o arau
シャワーを浴びる|シャワーをあびる|to take a shower|shawaa o abiru
お風呂に入る|おふろにはいる|to take a bath|ofuro ni hairu
着替える|きがえる|to change clothes
出かける|でかける|to go out
帰る|かえる|to return home; to go back
掃除|そうじ|cleaning
洗濯|せんたく|laundry; washing
料理|りょうり|cooking; cuisine; dish
買い物|かいもの|shopping
ゴミを出す|ごみをだす|to take out the rubbish|gomi o dasu
皿を洗う|さらをあらう|to wash the dishes|sara o arau
電気を消す|でんきをけす|to turn off the light|denki o kesu
目覚まし時計|めざましどけい|alarm clock
冷蔵庫|れいぞうこ|refrigerator; fridge
台所|だいどころ|kitchen
お風呂|おふろ|bath
トイレ|toilet; restroom
ベッド|bed
部屋|へや|room
家族|かぞく|family
近所|きんじょ|neighbourhood
散歩|さんぽ|walk; stroll
休み|やすみ|holiday; day off; break
毎日|まいにち|every day
疲れた|つかれた|I'm tired; tired|tsukareta
お腹が空いた|おなかがすいた|I'm hungry|onaka ga suita
喉が渇いた|のどがかわいた|I'm thirsty|nodo ga kawaita
眠い|ねむい|sleepy
おはよう|good morning
おやすみなさい|good night
いってきます|I'm off; see you later
いってらっしゃい|have a good day; see you later
ただいま|I'm home
お帰りなさい|おかえりなさい|welcome home
いただきます|let's eat (said before meals)
ごちそうさま|thanks for the meal
今日は何をする？|きょうはなにをする？|what are you doing today?|kyou wa nani o suru?
` },
    { id: 'c-shop', title: 'Shopping', jp: '買い物', words: `
買う|かう|to buy
売る|うる|to sell
店|みせ|shop; store
店員|てんいん|shop clerk
値段|ねだん|price
いくらですか|how much is it?|ikura desu ka
これはいくらですか|how much is this?|kore wa ikura desu ka
これをください|this one, please; I'll take this|kore o kudasai
見ているだけです|みているだけです|I'm just looking|mite iru dake desu
高い|たかい|tall; expensive; high
安い|やすい|cheap
円|えん|yen
現金|げんきん|cash
クレジットカード|credit card|kurejitto kaado
カードで払えますか|カードではらえますか|can I pay by card?|kaado de haraemasu ka
お釣り|おつり|change (money)
レシート|receipt|reshiito
袋|ふくろ|bag; sack
袋はいりません|ふくろはいりません|I don't need a bag|fukuro wa irimasen
試着してもいいですか|しちゃくしてもいいですか|may I try this on?|shichaku shite mo ii desu ka
試着室|しちゃくしつ|fitting room
サイズ|size
もっと大きいのはありますか|もっとおおきいのはありますか|do you have a bigger one?|motto ookii no wa arimasu ka
もっと小さいのはありますか|もっとちいさいのはありますか|do you have a smaller one?|motto chiisai no wa arimasu ka
色|いろ|colour
セール|sale
割引|わりびき|discount
税込|ぜいこみ|tax included
免税|めんぜい|tax-free; duty-free
レジ|cash register; checkout
売り場|うりば|sales floor; counter
デパート|department store
スーパー|supermarket
コンビニ|convenience store
服|ふく|clothes
靴|くつ|shoes
お土産|おみやげ|souvenir
財布|さいふ|wallet; purse
プレゼント|present; gift
包んでください|つつんでください|please wrap it|tsutsunde kudasai
営業中|えいぎょうちゅう|open (for business)
閉店|へいてん|closed; closing time
品切れ|しなぎれ|sold out; out of stock
` },
    { id: 'c-food', title: 'Restaurant', jp: '食事', words: `
レストラン|restaurant
食堂|しょくどう|cafeteria; dining hall
喫茶店|きっさてん|cafe; coffee shop
メニュー|menu
いらっしゃいませ|welcome (to our shop)
何名様ですか|なんめいさまですか|how many people?|nanmei-sama desu ka
二人です|ふたりです|two people, please|futari desu
予約しています|よやくしています|I have a reservation|yoyaku shite imasu
注文|ちゅうもん|order (food, goods)
すみません|excuse me; sorry
おすすめは何ですか|おすすめはなんですか|what do you recommend?|osusume wa nan desu ka
これにします|I'll have this|kore ni shimasu
水をください|みずをください|water, please|mizu o kudasai
お会計お願いします|おかいけいおねがいします|the bill, please; check, please|okaikei onegai shimasu
別々で|べつべつで|separately (paying separately)|betsubetsu de
美味しい|おいしい|delicious; tasty
いただきます|let's eat (said before meals)
ごちそうさま|thanks for the meal
乾杯|かんぱい|cheers!
箸|はし|chopsticks
お皿|おさら|plate; dish
コップ|cup; glass
飲み物|のみもの|drink
お酒|おさけ|alcohol; sake
ビール|beer
お茶|おちゃ|tea; green tea
辛い|からい|spicy; hot (taste)
甘い|あまい|sweet
肉|にく|meat
魚|さかな|fish
野菜|やさい|vegetable
アレルギーがあります|I have an allergy|arerugii ga arimasu
ベジタリアンです|I'm vegetarian|bejitarian desu
持ち帰り|もちかえり|takeaway; to go
店内で|てんないで|to eat in|tennai de
大盛り|おおもり|large portion
定食|ていしょく|set meal
食べ放題|たべほうだい|all-you-can-eat
飲み放題|のみほうだい|all-you-can-drink
寿司|すし|sushi
ラーメン|ramen
お弁当|おべんとう|boxed lunch; bento
` },
    { id: 'c-work', title: 'Work', jp: '仕事', words: `
仕事|しごと|work; job
会社|かいしゃ|company
会社員|かいしゃいん|office worker; company employee
社長|しゃちょう|company president
上司|じょうし|boss; superior
部長|ぶちょう|department manager
同僚|どうりょう|colleague; coworker
先輩|せんぱい|senior (at work or school)
後輩|こうはい|junior (at work or school)
事務所|じむしょ|office
会議|かいぎ|meeting; conference
会議室|かいぎしつ|meeting room
書類|しょるい|documents; papers
資料|しりょう|materials; data
メール|email
給料|きゅうりょう|salary; pay
残業|ざんぎょう|overtime (work)
出張|しゅっちょう|business trip
休憩|きゅうけい|break; rest
締め切り|しめきり|deadline
名刺|めいし|business card
働く|はたらく|to work
遅刻|ちこく|being late
予定|よてい|plan; schedule
連絡|れんらく|contact; getting in touch
相談|そうだん|consultation; asking for advice
面接|めんせつ|job interview
履歴書|りれきしょ|CV; résumé
転職|てんしょく|changing jobs
休暇|きゅうか|vacation; leave
在宅勤務|ざいたくきんむ|working from home
プロジェクト|project
お疲れ様です|おつかれさまです|thanks for your hard work|otsukaresama desu
お先に失礼します|おさきにしつれいします|excuse me for leaving before you|osaki ni shitsurei shimasu
よろしくお願いします|よろしくおねがいします|I look forward to working with you|yoroshiku onegai shimasu
失礼します|しつれいします|excuse me (entering or leaving)
承知しました|しょうちしました|understood; certainly|shouchi shimashita
少々お待ちください|しょうしょうおまちください|please wait a moment|shoushou omachi kudasai
確認します|かくにんします|I'll check; I'll confirm|kakunin shimasu
手伝いましょうか|てつだいましょうか|shall I help?|tetsudaimashou ka
` },
    { id: 'c-love', title: 'Dating & flirting', jp: '恋愛', words: `
恋愛|れんあい|romance; love
恋人|こいびと|lover; sweetheart
彼氏|かれし|boyfriend
彼女|かのじょ|she; girlfriend
デート|date (romantic)
好き|すき|like; liked
好きです|すきです|I like you|suki desu
大好きだよ|だいすきだよ|I really like you; I love you|daisuki da yo
愛してる|あいしてる|I love you|aishiteru
付き合う|つきあう|to go out with; to date
付き合ってください|つきあってください|please go out with me|tsukiatte kudasai
デートしませんか|would you like to go on a date?|deeto shimasen ka
一緒に行きませんか|いっしょにいきませんか|shall we go together?|issho ni ikimasen ka
今度ご飯に行こう|こんどごはんにいこう|let's go for a meal sometime|kondo gohan ni ikou
連絡先を教えてください|れんらくさきをおしえてください|can I have your contact details?|renrakusaki o oshiete kudasai
ラインやってる？|do you use LINE?|rain yatteru?
可愛いね|かわいいね|you're cute|kawaii ne
かっこいい|cool; good-looking
綺麗だね|きれいだね|you're beautiful|kirei da ne
笑顔が素敵|えがおがすてき|you have a lovely smile|egao ga suteki
優しいね|やさしいね|you're kind; you're sweet|yasashii ne
タイプ|my type (of person)|taipu
一目惚れ|ひとめぼれ|love at first sight
会いたい|あいたい|I want to see you; I miss you|aitai
また会いたいです|またあいたいです|I'd like to see you again|mata aitai desu
楽しかった|たのしかった|that was fun; I had fun|tanoshikatta
寂しい|さびしい|lonely
迎えに行くよ|むかえにいくよ|I'll come and pick you up|mukae ni iku yo
二人で|ふたりで|just the two of us|futari de
手をつなぐ|てをつなぐ|to hold hands|te o tsunagu
キス|kiss
告白|こくはく|confession (of love)
片思い|かたおもい|one-sided love; crush
両思い|りょうおもい|mutual love
結婚|けっこん|marriage
振られる|ふられる|to be dumped; to be rejected
別れる|わかれる|to break up; to separate
浮気|うわき|cheating; affair
` },
    { id: 'c-travel', title: 'Travel', jp: '旅行', words: `
旅行|りょこう|travel; trip
空港|くうこう|airport
飛行機|ひこうき|airplane
駅|えき|station
電車|でんしゃ|train
新幹線|しんかんせん|bullet train; shinkansen
地下鉄|ちかてつ|subway; underground
バス|bus
タクシー|taxi
切符|きっぷ|ticket
片道|かたみち|one way
往復|おうふく|round trip; return
指定席|していせき|reserved seat
自由席|じゆうせき|unreserved seat
何番線|なんばんせん|which platform?
乗り換え|のりかえ|transfer (trains)
地図|ちず|map
ホテル|hotel
旅館|りょかん|Japanese-style inn
チェックイン|check-in
チェックアウト|check-out
予約|よやく|reservation; booking
パスポート|passport
荷物|にもつ|luggage; baggage
コインロッカー|coin locker|koin rokkaa
両替|りょうがえ|currency exchange
観光|かんこう|sightseeing
お寺|おてら|temple
神社|じんじゃ|shrine
温泉|おんせん|hot spring
お土産|おみやげ|souvenir
写真|しゃしん|photograph
入口|いりぐち|entrance
出口|でぐち|exit
右|みぎ|right
左|ひだり|left
まっすぐ|straight ahead
駅はどこですか|えきはどこですか|where is the station?|eki wa doko desu ka
トイレはどこですか|where is the toilet?|toire wa doko desu ka
道に迷いました|みちにまよいました|I'm lost|michi ni mayoimashita
写真を撮ってもらえますか|しゃしんをとってもらえますか|could you take a photo for me?|shashin o totte moraemasu ka
英語を話せますか|えいごをはなせますか|do you speak English?|eigo o hanasemasu ka
日本語が少し話せます|にほんごがすこしはなせます|I speak a little Japanese|nihongo ga sukoshi hanasemasu
もう一度お願いします|もういちどおねがいします|once more, please|mou ichido onegai shimasu
ゆっくり話してください|ゆっくりはなしてください|please speak slowly|yukkuri hanashite kudasai
助けて|たすけて|help!
` },
    { id: 'c-health', title: 'Emergencies & health', jp: '健康', words: `
助けて|たすけて|help!
救急車|きゅうきゅうしゃ|ambulance
救急車を呼んでください|きゅうきゅうしゃをよんでください|please call an ambulance|kyuukyuusha o yonde kudasai
警察を呼んでください|けいさつをよんでください|please call the police|keisatsu o yonde kudasai
警察|けいさつ|police
交番|こうばん|police box
危ない|あぶない|dangerous
気をつけて|きをつけて|be careful; take care|ki o tsukete
火事|かじ|fire (disaster)
地震|じしん|earthquake
避難所|ひなんじょ|evacuation shelter
財布をなくしました|さいふをなくしました|I lost my wallet|saifu o nakushimashita
日本語が分かりません|にほんごがわかりません|I don't understand Japanese|nihongo ga wakarimasen
病院|びょういん|hospital
医者|いしゃ|doctor
看護師|かんごし|nurse
歯医者|はいしゃ|dentist
薬|くすり|medicine
薬局|やっきょく|pharmacy
保険証|ほけんしょう|health insurance card
診察|しんさつ|medical examination
病気|びょうき|illness; sick
怪我|けが|injury
風邪|かぜ|a cold (illness)
熱|ねつ|fever; heat
熱があります|ねつがあります|I have a fever|netsu ga arimasu
頭が痛い|あたまがいたい|I have a headache|atama ga itai
お腹が痛い|おなかがいたい|I have a stomach ache|onaka ga itai
ここが痛いです|ここがいたいです|it hurts here|koko ga itai desu
痛い|いたい|painful; sore
気分が悪い|きぶんがわるい|I feel sick; I feel unwell|kibun ga warui
吐き気|はきけ|nausea
咳|せき|cough
鼻水|はなみず|runny nose
喉|のど|throat
血|ち|blood
アレルギー|allergy|arerugii
具合|ぐあい|condition; health
大丈夫ですか|だいじょうぶですか|are you okay?|daijoubu desu ka
大丈夫です|だいじょうぶです|I'm okay|daijoubu desu
休む|やすむ|to rest; to take a day off
` },
    { id: 'c-talk', title: 'Small talk & friends', jp: '会話', words: `
初めまして|はじめまして|nice to meet you
よろしく|nice to meet you; please treat me well
自己紹介|じこしょうかい|self-introduction
お名前は何ですか|おなまえはなんですか|what's your name?|onamae wa nan desu ka
どこから来ましたか|どこからきましたか|where are you from?|doko kara kimashita ka
出身|しゅっしん|hometown; where one is from
お仕事は何ですか|おしごとはなんですか|what do you do (for work)?|oshigoto wa nan desu ka
趣味は何ですか|しゅみはなんですか|what are your hobbies?|shumi wa nan desu ka
何歳ですか|なんさいですか|how old are you?|nansai desu ka
どこに住んでいますか|どこにすんでいますか|where do you live?|doko ni sunde imasu ka
家族は何人ですか|かぞくはなんにんですか|how many people are in your family?|kazoku wa nannin desu ka
日本は初めてですか|にほんははじめてですか|is this your first time in Japan?|nihon wa hajimete desu ka
日本語を勉強しています|にほんごをべんきょうしています|I'm studying Japanese|nihongo o benkyou shite imasu
日本語が上手ですね|にほんごがじょうずですね|your Japanese is good|nihongo ga jouzu desu ne
まだまだです|not yet; I still have a long way to go|mada mada desu
お元気ですか|おげんきですか|how are you?|ogenki desu ka
元気です|げんきです|I'm fine|genki desu
最近どう？|さいきんどう？|how have you been lately?|saikin dou?
久しぶり|ひさしぶり|long time no see
週末は何をしましたか|しゅうまつはなにをしましたか|what did you do at the weekend?|shuumatsu wa nani o shimashita ka
天気がいいですね|てんきがいいですね|nice weather, isn't it?|tenki ga ii desu ne
暑いですね|あついですね|it's hot, isn't it?|atsui desu ne
寒いですね|さむいですね|it's cold, isn't it?|samui desu ne
いいですね|that sounds good; nice|ii desu ne
そうですね|that's right; let me see|sou desu ne
本当ですか|ほんとうですか|really?|hontou desu ka
なるほど|I see
私もです|わたしもです|me too|watashi mo desu
友達|ともだち|friend
友達になりましょう|ともだちになりましょう|let's be friends|tomodachi ni narimashou
一緒に|いっしょに|together
楽しかったです|たのしかったです|I had a good time|tanoshikatta desu
またね|see you; bye
じゃあまた|see you later|jaa mata
` },
    { id: 'c-dir', title: 'Directions', jp: '道案内', words: `
右|みぎ|right
左|ひだり|left
まっすぐ|straight ahead
前|まえ|front; before
後ろ|うしろ|behind; back
隣|となり|next to; neighbour
近く|ちかく|nearby; vicinity
向こう|むこう|over there; the other side
向かい|むかい|opposite; across from
手前|てまえ|just before; this side of
突き当たり|つきあたり|end of the street
角|かど|corner
交差点|こうさてん|intersection
信号|しんごう|traffic light
橋|はし|bridge
道|みち|road; way
地図|ちず|map
東|ひがし|east
西|にし|west
南|みなみ|south
北|きた|north
曲がる|まがる|to turn; to bend
渡る|わたる|to cross (a road, bridge)
迷う|まよう|to get lost
右に曲がってください|みぎにまがってください|please turn right|migi ni magatte kudasai
左に曲がってください|ひだりにまがってください|please turn left|hidari ni magatte kudasai
まっすぐ行ってください|まっすぐいってください|please go straight|massugu itte kudasai
二つ目の角|ふたつめのかど|the second corner|futatsume no kado
ここはどこですか|where am I?; where is this?|koko wa doko desu ka
近いですか|ちかいですか|is it near?|chikai desu ka
遠いですか|とおいですか|is it far?|tooi desu ka
歩いて何分ですか|あるいてなんぷんですか|how many minutes on foot?|aruite nanpun desu ka
この辺|このへん|around here|kono hen
東口|ひがしぐち|east exit
改札|かいさつ|ticket gate
ホーム|platform (station)|hoomu
乗り場|のりば|boarding area; stop
バス停|ばすてい|bus stop
入口|いりぐち|entrance
出口|でぐち|exit
` },
    { id: 'c-feel', title: 'Feelings & reactions', jp: '気持ち', words: `
嬉しい|うれしい|happy; glad
悲しい|かなしい|sad
楽しい|たのしい|fun; enjoyable
寂しい|さびしい|lonely
怖い|こわい|scary; afraid
恥ずかしい|はずかしい|embarrassed; shy
懐かしい|なつかしい|nostalgic
幸せ|しあわせ|happiness; happy
心配|しんぱい|worry; concern
安心|あんしん|relief; peace of mind
残念|ざんねん|too bad; unfortunate
退屈|たいくつ|boring; bored
つまらない|boring; dull
面白い|おもしろい|interesting; funny
疲れた|つかれた|I'm tired; tired|tsukareta
怒る|おこる|to get angry
笑う|わらう|to laugh; to smile
泣く|なく|to cry
驚く|おどろく|to be surprised
緊張する|きんちょうする|to be nervous|kinchou suru
ドキドキする|heart pounding; nervous; excited|dokidoki suru
イライラする|to be irritated; to be annoyed|iraira suru
ムカつく|むかつく|to be annoyed; irritating|mukatsuku
感動|かんどう|being deeply moved
がっかり|disappointed
びっくりした|I was surprised; you startled me|bikkuri shita
ほっとした|I'm relieved|hotto shita
すごい|amazing; great
まじで|seriously?; really?|maji de
やった|yay!; I did it!
よかった|thank goodness; that's good
最高|さいこう|the best; awesome
最悪|さいあく|the worst; terrible
うそ|no way!; a lie
へえ|oh really?; huh (interested)
大丈夫？|だいじょうぶ？|are you okay?|daijoubu?
ごめんね|sorry (casual)
気持ち|きもち|feeling
好き|すき|like; liked
嫌い|きらい|dislike; hated
` },
    { id: 'c-casual', title: 'Casual speech & texting', jp: 'タメ口', words: `
うん|yeah; yes (casual)
ううん|no; nope (casual)|uun
そうそう|right, right; exactly
だよね|right?; I know
わかる|I know, right; I get it
いいね|nice; sounds good
いいよ|sure; it's fine
じゃあね|bye; see ya
またね|see you; bye
ありがと|thanks (casual)
ごめん|sorry (casual)
おはよ|morning (casual)
おやすみ|good night (casual)
おつかれ|good work; cheers (casual)
やばい|crazy; awesome; terrible (slang)
まじで|seriously?; really?|maji de
すげー|amazing (slang)|sugee
めっちゃ|super; really (slang)
超|ちょう|super; ultra (slang)
ウケる|うける|that's hilarious (slang)
草|くさ|lol (internet slang)
まあまあ|so-so
別に|べつに|not really; nothing in particular
何してる？|なにしてる？|what are you doing?|nani shiteru?
今どこ？|いまどこ？|where are you now?|ima doko?
暇？|ひま？|are you free?|hima?
行こう|いこう|let's go
楽しみ|たのしみ|looking forward to it
ちょっと遅れる|ちょっとおくれる|I'll be a bit late|chotto okureru
着いた|ついた|I've arrived; I'm here|tsuita
ちょっと待って|ちょっとまって|wait a moment
了解|りょうかい|got it; OK
おけ|OK (texting)
既読|きどく|read (message seen)
スタンプ|sticker (in chat apps)
写メ|しゃめ|phone photo (slang)
` },
    // Youth slang that is in everyday use (texting, social media, school), not one-season memes.
    { id: 'c-slang', title: 'Slang', jp: '若者言葉', words: `
あざっす|thanks (very casual; short for ありがとうございます)
あざす|thanks (very casual)
それな|exactly; so true; same
ほんそれ|so true (short for 本当にそれ)
それはそう|fair point; that's true|sore wa sou
わかりみ|so relatable; I totally get it
あーね|ah, I see; makes sense|aa ne
りょ|got it (short for 了解)
おけまる|okie-dokie (cute OK)
とりま|for now; anyway (short for とりあえず、まあ)
ちな|by the way (short for ちなみに)
ワンチャン|maybe; there's a chance (from "one chance")
ガチ|for real; seriously; serious
ガチ勢|ガチぜい|hardcore fans or players|gachi zei
やばい|crazy; awesome; terrible (slang)
エモい|nostalgic; moving; full of feels
チルい|chill; relaxed
しんどい|exhausting; too much (also: overwhelmingly cute)
尊い|とうとい|precious; too perfect (about someone you adore)
推し|おし|your fave (idol, character, member)
推し活|おしかつ|supporting your fave (merch, concerts)
推せる|おせる|stan-worthy; I'd support that
沼|ぬま|an obsession you can't get out of (lit. swamp)
神|かみ|amazing; god-tier
優勝|ゆうしょう|the best; a total win (e.g. great food)
しか勝たん|しかかたん|nothing beats it; the best (〜しか勝たん)|shika katan
爆上がり|ばくあがり|skyrocketing (mood, hype)
鬼|おに|super; extremely (as in 鬼かわいい)
草|くさ|lol (internet slang)
ワロタ|lol; I laughed (internet slang)
ぴえん|boohoo; sad (cute)
かわちい|cute (cutesy かわいい)
すこ|like; love (cutesy 好き)
きまず|awkward (short for 気まずい)
ありよりのあり|more yes than no; pretty good|ari yori no ari
なしよりのなし|more no than yes; not great|nashi yori no nashi
あたおか|crazy (short for 頭がおかしい)
陽キャ|ようキャ|outgoing person; extrovert|youkya
陰キャ|いんキャ|introvert; quiet loner type|inkya
パリピ|party person
リア充|リアじゅう|someone with a happy real life (often dating)|riajuu
ぼっち|loner; on your own
イツメン|usual crew (short for いつものメンバー)
ズッ友|ずっとも|friends forever|zuttomo
フッ軽|ふっかる|always up for plans|fukkaru
ノリ|vibe; going along with the mood
彼ピ|かれピ|boyfriend (cute)|karepi
好きピ|すきピ|crush; the person you like|sukipi
キュンです|that gives me butterflies|kyun desu
蛙化現象|かえるかげんしょう|suddenly getting the ick for someone
匂わせ|においわせ|hinting (at a secret relationship) on social media
映え|ばえ|photogenic; Instagrammable
盛れる|もれる|to look good (in a photo)
ビジュ|looks; appearance (from "visual")
バズる|to go viral
ググる|to google
ディスる|to diss
ネタバレ|spoiler
にわか|casual fan; bandwagoner
ドタキャン|last-minute cancellation
既読スルー|きどくスルー|leaving someone on read|kidoku suruu
未読無視|みどくむし|ignoring a message without opening it
秒で|びょうで|in a second; instantly|byou de
ガン見|ガンみ|staring hard|ganmi
メンブレ|feeling crushed (from "mental break")
病む|やむ|to feel down (slang)
詰んだ|つんだ|it's over; I'm screwed
だるい|what a drag; so tiring
うざい|annoying
きもい|gross; creepy
タイパ|time efficiency (from "time performance")
コスパ|value for money (from "cost performance")
親ガチャ|おやガチャ|luck of the draw with your parents|oya gacha
界隈|かいわい|scene; crowd; community (〜界隈)
` },
    { id: 'c-polite', title: 'Polite & keigo', jp: '敬語', words: `
敬語|けいご|polite language; honorifics
ありがとうございます|thank you (polite)|arigatou gozaimasu
どうもありがとうございました|thank you very much|doumo arigatou gozaimashita
いらっしゃいませ|welcome (to our shop)
かしこまりました|certainly; understood (polite)
承知しました|しょうちしました|understood; certainly|shouchi shimashita
少々お待ちください|しょうしょうおまちください|please wait a moment|shoushou omachi kudasai
お待たせしました|おまたせしました|sorry to keep you waiting|omatase shimashita
恐れ入ります|おそれいります|excuse me; thank you (very polite)|osore irimasu
申し訳ありません|もうしわけありません|I'm very sorry|moushiwake arimasen
申し訳ございません|もうしわけございません|I am terribly sorry (very polite)|moushiwake gozaimasen
失礼します|しつれいします|excuse me (entering or leaving)
お世話になっております|おせわになっております|thank you for your continued support|osewa ni natte orimasu
よろしくお願いいたします|よろしくおねがいいたします|thank you in advance (very polite)|yoroshiku onegai itashimasu
どうぞよろしく|nice to meet you|douzo yoroshiku
お先にどうぞ|おさきにどうぞ|after you; please go ahead|osaki ni douzo
ご注文はお決まりですか|ごちゅうもんはおきまりですか|are you ready to order?|gochuumon wa okimari desu ka
お名前をお願いします|おなまえをおねがいします|may I have your name, please?|onamae o onegai shimasu
お客様|おきゃくさま|customer (polite)
様|さま|Mr; Ms (very polite)
ございます|to be; to have (very polite)
いらっしゃる|to come; to go; to be (honorific)
おっしゃる|to say (honorific)
召し上がる|めしあがる|to eat; to drink (honorific)
ご覧になる|ごらんになる|to see; to look (honorific)
なさる|to do (honorific)
くださる|to give (to me, honorific)
申す|もうす|to say; to be called (humble)
参る|まいる|to go; to come (humble)
伺う|うかがう|to visit; to ask (humble)
拝見する|はいけんする|to see; to look (humble)
いただく|to receive; to eat (humble)
存じる|ぞんじる|to know (humble)
おります|to be (humble)
` },
    { id: 'c-time', title: 'Time, dates & numbers', jp: '時間', words: `
ゼロ|zero
一|いち|one
二|に|two
三|さん|three
四|よん|four
五|ご|five
六|ろく|six
七|なな|seven
八|はち|eight
九|きゅう|nine
十|じゅう|ten
百|ひゃく|hundred
千|せん|thousand
万|まん|ten thousand
何時|なんじ|what time
時間|じかん|time; hours
分|ふん|minute
半|はん|half; half past
午前|ごぜん|morning; a.m.
午後|ごご|afternoon; p.m.
今日|きょう|today
明日|あした|tomorrow
昨日|きのう|yesterday
月曜日|げつようび|Monday
火曜日|かようび|Tuesday
水曜日|すいようび|Wednesday
木曜日|もくようび|Thursday
金曜日|きんようび|Friday
土曜日|どようび|Saturday
日曜日|にちようび|Sunday
一月|いちがつ|January
二月|にがつ|February
三月|さんがつ|March
四月|しがつ|April
五月|ごがつ|May
六月|ろくがつ|June
七月|しちがつ|July
八月|はちがつ|August
九月|くがつ|September
十月|じゅうがつ|October
十一月|じゅういちがつ|November
十二月|じゅうにがつ|December
一日|ついたち|1st (day of the month)
二日|ふつか|2nd (day of the month); two days
三日|みっか|3rd (day of the month); three days
四日|よっか|4th (day of the month); four days
五日|いつか|5th (day of the month); five days
十日|とおか|10th (day of the month); ten days
二十日|はつか|20th (day of the month); twenty days
一つ|ひとつ|one (thing)
二つ|ふたつ|two (things)
三つ|みっつ|three (things)
一人|ひとり|one person; alone
二人|ふたり|two people
一枚|いちまい|one (flat thing, e.g. paper)
一本|いっぽん|one (long thing, e.g. bottle)
一匹|いっぴき|one (small animal)
一個|いっこ|one (small object)
一回|いっかい|once; one time
` },
    { id: 'c-home', title: 'Home & renting', jp: '住まい', words: `
アパート|apartment|apaato
マンション|apartment block; condominium|manshon
一軒家|いっけんや|detached house
家賃|やちん|rent
敷金|しききん|security deposit
礼金|れいきん|key money
大家|おおや|landlord
不動産屋|ふどうさんや|real estate agent
契約|けいやく|contract
引っ越し|ひっこし|moving house
引っ越す|ひっこす|to move house
住所|じゅうしょ|address
間取り|まどり|floor plan; room layout
部屋|へや|room
台所|だいどころ|kitchen
お風呂|おふろ|bath
トイレ|toilet; restroom
玄関|げんかん|entrance hall; front door
窓|まど|window
壁|かべ|wall
床|ゆか|floor
階段|かいだん|stairs
庭|にわ|garden; yard
畳|たたみ|tatami mat
押し入れ|おしいれ|closet (Japanese style)
家具|かぐ|furniture
ベッド|bed
布団|ふとん|futon
エアコン|air conditioner
冷蔵庫|れいぞうこ|refrigerator; fridge
洗濯機|せんたくき|washing machine
電子レンジ|でんしレンジ|microwave oven|denshi renji
掃除機|そうじき|vacuum cleaner
電気代|でんきだい|electricity bill
水道|すいどう|water supply
ガス|gas
鍵|かぎ|key; lock
隣の人|となりのひと|neighbour (next door)|tonari no hito
ゴミの日|ごみのひ|rubbish collection day|gomi no hi
燃えるゴミ|もえるごみ|burnable rubbish|moeru gomi
` },
    { id: 'c-hobby', title: 'Hobbies & entertainment', jp: '趣味', words: `
趣味|しゅみ|hobby
暇な時|ひまなとき|in my free time|hima na toki
映画|えいが|movie
映画館|えいがかん|cinema; movie theatre
音楽|おんがく|music
歌|うた|song
歌う|うたう|to sing
踊る|おどる|to dance
カラオケ|karaoke
コンサート|concert
ライブ|live show; gig
楽器|がっき|musical instrument
ギター|guitar
ピアノ|piano
弾く|ひく|to play (an instrument)
読書|どくしょ|reading (books)
小説|しょうせつ|novel
漫画|まんが|manga; comics
アニメ|anime
ゲーム|game
ゲームをする|to play video games|geemu o suru
ドラマ|TV drama
番組|ばんぐみ|TV programme; show
ファン|fan
スポーツ|sports
サッカー|soccer; football
野球|やきゅう|baseball
試合|しあい|match; game
チーム|team
応援|おうえん|cheering; support
練習|れんしゅう|practice
ジム|gym
泳ぐ|およぐ|to swim
走る|はしる|to run
登山|とざん|mountain climbing; hiking
キャンプ|camping
釣り|つり|fishing
写真|しゃしん|photograph
絵を描く|えをかく|to draw; to paint|e o kaku
美術館|びじゅつかん|art museum
` },
    { id: 'c-cook', title: 'Food & cooking', jp: '料理', words: `
料理|りょうり|cooking; cuisine; dish
料理する|りょうりする|to cook|ryouri suru
作る|つくる|to make
切る|きる|to cut
焼く|やく|to grill; to bake; to burn
煮る|にる|to simmer; to boil
揚げる|あげる|to deep-fry
炒める|いためる|to stir-fry
茹でる|ゆでる|to boil (in water)
混ぜる|まぜる|to mix
材料|ざいりょう|material; ingredients
味|あじ|taste; flavour
甘い|あまい|sweet
辛い|からい|spicy; hot (taste)
苦い|にがい|bitter
酸っぱい|すっぱい|sour
しょっぱい|salty
美味しそう|おいしそう|looks delicious
お腹いっぱい|おなかいっぱい|I'm full|onaka ippai
塩|しお|salt
砂糖|さとう|sugar
醤油|しょうゆ|soy sauce
味噌|みそ|miso
油|あぶら|oil
酢|す|vinegar
米|こめ|rice (uncooked)
卵|たまご|egg
牛乳|ぎゅうにゅう|milk
豆腐|とうふ|tofu
豚肉|ぶたにく|pork
牛肉|ぎゅうにく|beef
鶏肉|とりにく|chicken (meat)
玉ねぎ|たまねぎ|onion
じゃがいも|potato
人参|にんじん|carrot
キャベツ|cabbage
トマト|tomato
鍋|なべ|pot; hot pot
フライパン|frying pan
包丁|ほうちょう|kitchen knife
冷凍|れいとう|frozen; freezing
賞味期限|しょうみきげん|best-before date
` },
    { id: 'c-tech', title: 'Phone & tech', jp: 'スマホ', words: `
スマホ|smartphone
携帯|けいたい|mobile phone
電話する|でんわする|to phone; to call|denwa suru
電話番号|でんわばんごう|phone number
メッセージ|message
メール|email
アプリ|app; application
ネット|internet (short)
ワイファイ|wifi|waifai
パスワード|password
充電|じゅうでん|charging (a battery)
充電器|じゅうでんき|charger
電池が切れた|でんちがきれた|my battery died|denchi ga kireta
画面|がめん|screen
パソコン|computer; PC
電源|でんげん|power (switch)
音量|おんりょう|volume
動画|どうが|video
写真を送る|しゃしんをおくる|to send a photo|shashin o okuru
ダウンロード|download
設定|せってい|settings
更新|こうしん|update
ログイン|log in
アカウント|account
検索|けんさく|search
送信|そうしん|send (a message)
保存|ほぞん|save
削除|さくじょ|delete
使い方|つかいかた|how to use
繋がらない|つながらない|can't connect|tsunagaranai
壊れた|こわれた|it's broken|kowareta
既読|きどく|read (message seen)
` },
    { id: 'c-culture', title: 'Culture & etiquette', jp: '文化', words: `
お辞儀|おじぎ|bow
挨拶|あいさつ|greeting
靴を脱ぐ|くつをぬぐ|to take off one's shoes|kutsu o nugu
スリッパ|slippers
順番|じゅんばん|order; turn (in line)
並ぶ|ならぶ|to line up
静かに|しずかに|quietly|shizuka ni
食べ歩き|たべあるき|eating while walking
贈り物|おくりもの|gift
お土産|おみやげ|souvenir
お寺|おてら|temple
神社|じんじゃ|shrine
鳥居|とりい|shrine gate
お参り|おまいり|visiting a shrine or temple to pray
お賽銭|おさいせん|offering money (at a shrine)
おみくじ|fortune slip
温泉|おんせん|hot spring
銭湯|せんとう|public bath
入れ墨|いれずみ|tattoo
着物|きもの|kimono
浴衣|ゆかた|summer kimono
祭り|まつり|festival
花火|はなび|fireworks
花見|はなみ|cherry-blossom viewing
桜|さくら|cherry blossom
正月|しょうがつ|New Year
大晦日|おおみそか|New Year's Eve
年賀状|ねんがじょう|New Year's card
お年玉|おとしだま|New Year's money gift
お盆|おぼん|Obon (summer festival of the dead)
茶道|さどう|tea ceremony
書道|しょどう|calligraphy
畳|たたみ|tatami mat
敬語|けいご|polite language; honorifics
先輩|せんぱい|senior (at work or school)
いただきます|let's eat (said before meals)
ごちそうさま|thanks for the meal
` },
  ];

  // A word that is also in the tier lists shares its card, unless the category means something else by it
  // (草 is "grass" in the tiers but "lol" as slang): then it gets its own card, shared by categories with that sense.
  const known = new Map(WORDS.map(w => [w.id, w]));
  const senseWords = m => new Set(m.toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^a-z']+/).filter(x => x.length > 1));
  const sameSense = (a, b) => { const A = senseWords(a); return [...senseWords(b)].some(x => A.has(x)); };
  const pick = w => {
    const k = known.get(w.id);
    if (!k) return w;
    if (sameSense(k.meaning, w.meaning)) return k;
    return { ...w, id: w.id + '#' + [...senseWords(w.meaning)][0] };
  };
  return LIST.map(c => ({ ...c, items: parseWordLines(c.words).map(pick) }));
})();
