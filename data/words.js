// Common Japanese vocabulary, most useful first. Tier 1 = first 250, Tier 2 = up to 500, Tier 3 = up to 1000.
// Line format:  kanji|kana|meaning[|romaji]   or, for words written in kana:  kana|meaning[|romaji]
// Meanings are separated by ';'. The optional romaji overrides the automatic one (particle は = wa etc.).
'use strict';

// Parses word lines (shared with data/categories.js). Each word's id comes from its spelling,
// so the same word in a tier and a category shares its study progress.
function parseWordLines(raw) {
  const JP = /[぀-ヿ一-鿿]/;
  const seen = new Set();
  const out = [];
  raw.trim().split('\n').forEach(line => {
    line = line.trim();
    if (!line || line.startsWith('#')) return;
    const p = line.split('|');
    let kanji = '', kana, meaning, romaji;
    if (p.length >= 3 && JP.test(p[1])) [kanji, kana, meaning, romaji] = p;
    else [kana, meaning, romaji] = p;
    if (kanji === kana) kanji = '';
    const id = 'w:' + (kanji || kana) + '|' + kana;
    if (seen.has(id)) { console.warn('Duplicate word', line); return; }
    seen.add(id);
    out.push({ id, kanji, kana, meaning, romaji: romaji || Romaji.toRomaji(kana) });
  });
  return out;
}

const WORDS = (() => {
  const RAW = `
私|わたし|I; me
あなた|you
彼|かれ|he; boyfriend
彼女|かのじょ|she; girlfriend
これ|this (one)
それ|that (one)
あれ|that one over there
どれ|which (one)
ここ|here
そこ|there
あそこ|over there
どこ|where
この|this (+ noun)
その|that (+ noun)
何|なに|what
誰|だれ|who
いつ|when
どう|how
なぜ|why
どうして|why; how
いくら|how much
いくつ|how many; how old
はい|yes
いいえ|no
こんにちは|hello; good afternoon|konnichiwa
こんばんは|good evening|konbanwa
おはよう|good morning
さようなら|goodbye
ありがとう|thank you
すみません|excuse me; sorry
ごめんなさい|I'm sorry
お願いします|おねがいします|please
どうぞ|please; go ahead; here you are
人|ひと|person
男|おとこ|man; male
女|おんな|woman; female
子供|こども|child
友達|ともだち|friend
家族|かぞく|family
お父さん|おとうさん|father
お母さん|おかあさん|mother
先生|せんせい|teacher
学生|がくせい|student
名前|なまえ|name
日本|にほん|Japan
日本語|にほんご|Japanese (language)
英語|えいご|English (language)
言葉|ことば|word; language
国|くに|country
家|いえ|house; home
部屋|へや|room
学校|がっこう|school
会社|かいしゃ|company
仕事|しごと|work; job
店|みせ|shop; store
駅|えき|station
電車|でんしゃ|train
車|くるま|car
道|みち|road; way
町|まち|town
水|みず|water
お茶|おちゃ|tea; green tea
ご飯|ごはん|rice; meal
食べ物|たべもの|food
飲み物|のみもの|drink
肉|にく|meat
魚|さかな|fish
野菜|やさい|vegetable
お金|おかね|money
時間|じかん|time; hours
今|いま|now
今日|きょう|today
明日|あした|tomorrow
昨日|きのう|yesterday
朝|あさ|morning
昼|ひる|noon; daytime
夜|よる|night; evening
毎日|まいにち|every day
年|とし|year; age
日|ひ|day; sun
時|とき|time; when
今年|ことし|this year
天気|てんき|weather
雨|あめ|rain
雪|ゆき|snow
空|そら|sky
山|やま|mountain
川|かわ|river
海|うみ|sea; ocean
木|き|tree; wood
花|はな|flower
犬|いぬ|dog
猫|ねこ|cat
本|ほん|book
電話|でんわ|telephone; phone call
写真|しゃしん|photograph
映画|えいが|movie
音楽|おんがく|music
手|て|hand
目|め|eye
耳|みみ|ear
口|くち|mouth
頭|あたま|head
足|あし|foot; leg
体|からだ|body
心|こころ|heart; mind
気|き|spirit; mind; mood
病気|びょうき|illness; sick
物|もの|thing; object
事|こと|thing; matter
所|ところ|place
前|まえ|front; before
後|あと|after; later
上|うえ|above; up; on top
下|した|below; under
中|なか|inside; middle
外|そと|outside
右|みぎ|right
左|ひだり|left
隣|となり|next to; neighbour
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
円|えん|yen
一つ|ひとつ|one (thing)
二つ|ふたつ|two (things)
三つ|みっつ|three (things)
一人|ひとり|one person; alone
二人|ふたり|two people
全部|ぜんぶ|all; everything
少し|すこし|a little; a few
たくさん|many; a lot
もっと|more
とても|very
ちょっと|a little; a moment
よく|often; well
また|again; also
まだ|still; not yet
もう|already; anymore
すぐ|immediately; soon
いつも|always
時々|ときどき|sometimes
一緒に|いっしょに|together
一番|いちばん|number one; the most
本当|ほんとう|truth; real
大丈夫|だいじょうぶ|okay; all right
好き|すき|like; liked
嫌い|きらい|dislike; hated
上手|じょうず|good at; skilled
下手|へた|bad at; unskilled
元気|げんき|healthy; energetic; fine
静か|しずか|quiet
有名|ゆうめい|famous
大切|たいせつ|important; precious
簡単|かんたん|easy; simple
綺麗|きれい|pretty; clean
大きい|おおきい|big
小さい|ちいさい|small
新しい|あたらしい|new
古い|ふるい|old (things)
いい|good
悪い|わるい|bad
高い|たかい|tall; expensive; high
安い|やすい|cheap
長い|ながい|long
短い|みじかい|short
早い|はやい|early
速い|はやい|fast
遅い|おそい|late; slow
多い|おおい|many; a lot
少ない|すくない|few
暑い|あつい|hot (weather)
寒い|さむい|cold (weather)
冷たい|つめたい|cold (to the touch)
難しい|むずかしい|difficult
優しい|やさしい|kind; gentle
楽しい|たのしい|fun; enjoyable
嬉しい|うれしい|happy; glad
悲しい|かなしい|sad
面白い|おもしろい|interesting; funny
美味しい|おいしい|delicious; tasty
可愛い|かわいい|cute
忙しい|いそがしい|busy
近い|ちかい|near; close
遠い|とおい|far
強い|つよい|strong
弱い|よわい|weak
白い|しろい|white
黒い|くろい|black
赤い|あかい|red
青い|あおい|blue
若い|わかい|young
欲しい|ほしい|want; desired
する|to do
ある|to exist; to have (things)
いる|to exist; to be (people, animals)
なる|to become
言う|いう|to say
行く|いく|to go
来る|くる|to come
帰る|かえる|to return home; to go back
見る|みる|to see; to watch; to look
聞く|きく|to hear; to listen; to ask
話す|はなす|to speak; to talk
読む|よむ|to read
書く|かく|to write
食べる|たべる|to eat
飲む|のむ|to drink
思う|おもう|to think
分かる|わかる|to understand
知る|しる|to know
できる|can; to be able to
買う|かう|to buy
待つ|まつ|to wait
会う|あう|to meet
作る|つくる|to make
使う|つかう|to use
持つ|もつ|to hold; to have
取る|とる|to take
入る|はいる|to enter
出る|でる|to leave; to go out
始まる|はじまる|to begin
終わる|おわる|to end; to finish
寝る|ねる|to sleep; to go to bed
起きる|おきる|to wake up; to get up
住む|すむ|to live (reside)
働く|はたらく|to work
休む|やすむ|to rest; to take a day off
遊ぶ|あそぶ|to play; to hang out
歩く|あるく|to walk
走る|はしる|to run
教える|おしえる|to teach; to tell
勉強|べんきょう|study
開ける|あける|to open
閉める|しめる|to close; to shut
着る|きる|to wear; to put on (clothes)
置く|おく|to put; to place
そして|and; and then
でも|but
だから|so; therefore
じゃあ|well then
今晩|こんばん|tonight; this evening
今朝|けさ|this morning
来週|らいしゅう|next week
先週|せんしゅう|last week
来年|らいねん|next year
去年|きょねん|last year
午前|ごぜん|morning; a.m.
午後|ごご|afternoon; p.m.
誕生日|たんじょうび|birthday
休み|やすみ|holiday; day off; break
夏|なつ|summer
冬|ふゆ|winter
春|はる|spring
秋|あき|autumn; fall
何時|なんじ|what time
半|はん|half; half past
朝ご飯|あさごはん|breakfast
昼ご飯|ひるごはん|lunch
晩ご飯|ばんごはん|dinner
パン|bread
卵|たまご|egg
牛乳|ぎゅうにゅう|milk
果物|くだもの|fruit
お酒|おさけ|alcohol; sake
コーヒー|coffee
料理|りょうり|cooking; cuisine; dish
病院|びょういん|hospital
医者|いしゃ|doctor
薬|くすり|medicine
銀行|ぎんこう|bank
図書館|としょかん|library
公園|こうえん|park
大学|だいがく|university
飛行機|ひこうき|airplane
自転車|じてんしゃ|bicycle
バス|bus
旅行|りょこう|travel; trip
東京|とうきょう|Tokyo
外国|がいこく|foreign country
外国人|がいこくじん|foreigner
世界|せかい|world
窓|まど|window
机|つくえ|desk
椅子|いす|chair
テレビ|television; TV
時計|とけい|clock; watch
鍵|かぎ|key; lock
鞄|かばん|bag
傘|かさ|umbrella
靴|くつ|shoes
服|ふく|clothes
新聞|しんぶん|newspaper
紙|かみ|paper
宿題|しゅくだい|homework
問題|もんだい|problem; question
質問|しつもん|question
答え|こたえ|answer
意味|いみ|meaning
漢字|かんじ|kanji; Chinese characters
話|はなし|talk; story
声|こえ|voice
音|おと|sound
色|いろ|colour
大人|おとな|adult
男の子|おとこのこ|boy
女の子|おんなのこ|girl
両親|りょうしん|parents
兄弟|きょうだい|siblings; brothers
父|ちち|(my) father
母|はは|(my) mother
兄|あに|(my) older brother
姉|あね|(my) older sister
弟|おとうと|younger brother
妹|いもうと|younger sister
皆|みんな|everyone; everybody
自分|じぶん|oneself; myself
僕|ぼく|I; me (used by males)
何か|なにか|something
誰か|だれか|someone
皆さん|みなさん|everyone (polite)
気持ち|きもち|feeling
理由|りゆう|reason
考え|かんがえ|idea; thought
夢|ゆめ|dream
生活|せいかつ|life; daily living
練習|れんしゅう|practice
約束|やくそく|promise; appointment
趣味|しゅみ|hobby
歌|うた|song
歌う|うたう|to sing
泳ぐ|およぐ|to swim
乗る|のる|to ride; to get on
降りる|おりる|to get off; to go down
降る|ふる|to fall (rain, snow)
送る|おくる|to send
貸す|かす|to lend
借りる|かりる|to borrow; to rent
返す|かえす|to return (something)
払う|はらう|to pay
洗う|あらう|to wash
覚える|おぼえる|to remember; to memorize
忘れる|わすれる|to forget
探す|さがす|to look for; to search
見つける|みつける|to find
決める|きめる|to decide
考える|かんがえる|to think about; to consider
困る|こまる|to be in trouble; to be troubled
疲れる|つかれる|to get tired
死ぬ|しぬ|to die
始める|はじめる|to start; to begin (something)
止める|とめる|to stop (something)
止まる|とまる|to stop; to come to a halt
変わる|かわる|to change
付ける|つける|to attach; to turn on
消す|けす|to turn off; to erase
もらう|to receive; to get
あげる|to give
くれる|to give (to me)
撮る|とる|to take (a photo)
手伝う|てつだう|to help
頑張る|がんばる|to do one's best; to try hard
違う|ちがう|to be different; to be wrong
着く|つく|to arrive
出かける|でかける|to go out
笑う|わらう|to laugh; to smile
泣く|なく|to cry
入れる|いれる|to put in
出す|だす|to take out; to send; to submit
明るい|あかるい|bright; cheerful
暗い|くらい|dark
重い|おもい|heavy
軽い|かるい|light (weight)
広い|ひろい|wide; spacious
狭い|せまい|narrow; small (space)
甘い|あまい|sweet
辛い|からい|spicy; hot (taste)
痛い|いたい|painful; sore
眠い|ねむい|sleepy
汚い|きたない|dirty
危ない|あぶない|dangerous
うるさい|noisy; annoying
すごい|amazing; great
暖かい|あたたかい|warm
涼しい|すずしい|cool (weather)
低い|ひくい|low; short (height)
便利|べんり|convenient
暇|ひま|free time; not busy
大変|たいへん|hard; terrible; very
必要|ひつよう|necessary; need
心配|しんぱい|worry; concern
同じ|おなじ|same
色々|いろいろ|various
駄目|だめ|no good; not allowed
ゆっくり|slowly
きっと|surely; certainly
たぶん|probably; maybe
全然|ぜんぜん|not at all
あまり|not very; not much
初めて|はじめて|for the first time
最初|さいしょ|first; beginning
最後|さいご|last; end
特に|とくに|especially
もちろん|of course
本当に|ほんとうに|really; truly
次|つぎ|next
今度|こんど|next time; this time
後で|あとで|later
ずっと|the whole time; by far
もし|if
しかし|however
おやすみなさい|good night
いただきます|let's eat (said before meals)
ごちそうさま|thanks for the meal
初めまして|はじめまして|nice to meet you
よろしく|nice to meet you; please treat me well
いってきます|I'm off; see you later
ただいま|I'm home
おめでとう|congratulations
もしもし|hello (on the phone)
どういたしまして|you're welcome
なるほど|I see
ええ|yes; yeah
あの|um; that (over there)
こんな|this kind of
そんな|that kind of
どんな|what kind of
だけ|only; just
くらい|about; approximately
頃|ころ|around (a time)
ため|for the sake of; because of
今週|こんしゅう|this week
今月|こんげつ|this month
来月|らいげつ|next month
先月|せんげつ|last month
週末|しゅうまつ|weekend
月曜日|げつようび|Monday
火曜日|かようび|Tuesday
水曜日|すいようび|Wednesday
木曜日|もくようび|Thursday
金曜日|きんようび|Friday
土曜日|どようび|Saturday
日曜日|にちようび|Sunday
分|ふん|minute
砂糖|さとう|sugar
塩|しお|salt
味|あじ|taste; flavour
レストラン|restaurant
郵便局|ゆうびんきょく|post office
教室|きょうしつ|classroom
空港|くうこう|airport
タクシー|taxi
地下鉄|ちかてつ|subway; underground
切符|きっぷ|ticket
地図|ちず|map
ホテル|hotel
入口|いりぐち|entrance
出口|でぐち|exit
ドア|door
パソコン|computer; PC
携帯|けいたい|mobile phone
帽子|ぼうし|hat; cap
眼鏡|めがね|glasses
財布|さいふ|wallet; purse
お土産|おみやげ|souvenir
荷物|にもつ|luggage; baggage
雑誌|ざっし|magazine
辞書|じしょ|dictionary
ペン|pen
鉛筆|えんぴつ|pencil
試験|しけん|exam; test
字|じ|character; handwriting
文|ぶん|sentence
形|かたち|shape; form
赤ちゃん|あかちゃん|baby
夫|おっと|(my) husband
妻|つま|(my) wife
息子|むすこ|son
娘|むすめ|daughter
お兄さん|おにいさん|older brother
お姉さん|おねえさん|older sister
おじいさん|grandfather; old man
おばあさん|grandmother; old woman
俺|おれ|I; me (male, casual)
彼ら|かれら|they; them
どこか|somewhere
いつか|someday; sometime
何も|なにも|nothing (with negative)
誰も|だれも|nobody (with negative)
方|かた|person (polite)
客|きゃく|guest; customer
店員|てんいん|shop clerk
会社員|かいしゃいん|office worker; company employee
警察|けいさつ|police
気分|きぶん|mood; feeling
意見|いけん|opinion
愛|あい|love
人生|じんせい|life (one's lifetime)
命|いのち|life
経験|けいけん|experience
説明|せつめい|explanation
準備|じゅんび|preparation
予定|よてい|plan; schedule
用事|ようじ|errand; things to do
スポーツ|sports
運動|うんどう|exercise
野球|やきゅう|baseball
サッカー|soccer; football
ゲーム|game
踊る|おどる|to dance
飛ぶ|とぶ|to fly; to jump
脱ぐ|ぬぐ|to take off (clothes)
履く|はく|to put on (shoes, trousers)
信じる|しんじる|to believe
感じる|かんじる|to feel
生まれる|うまれる|to be born
生きる|いきる|to live; to be alive
結婚|けっこん|marriage
続ける|つづける|to continue (something)
変える|かえる|to change (something)
開く|あく|to open (by itself)
閉まる|しまる|to close (by itself)
並ぶ|ならぶ|to line up
集める|あつめる|to collect; to gather
渡す|わたす|to hand over
渡る|わたる|to cross (a road, bridge)
曲がる|まがる|to turn; to bend
急ぐ|いそぐ|to hurry
引く|ひく|to pull
押す|おす|to push; to press
吸う|すう|to breathe in; to smoke
怒る|おこる|to get angry
戻る|もどる|to go back; to return
過ぎる|すぎる|to pass; to exceed
残る|のこる|to remain; to be left
選ぶ|えらぶ|to choose
調べる|しらべる|to look up; to investigate
直す|なおす|to fix; to correct
壊れる|こわれる|to break; to be broken
落ちる|おちる|to fall; to drop
落とす|おとす|to drop (something)
上がる|あがる|to go up; to rise
下がる|さがる|to go down; to fall
登る|のぼる|to climb
動く|うごく|to move
運ぶ|はこぶ|to carry
見える|みえる|to be visible; can see
聞こえる|きこえる|to be audible; can hear
要る|いる|to need
売る|うる|to sell
立つ|たつ|to stand
座る|すわる|to sit
習う|ならう|to learn (from someone)
見せる|みせる|to show
呼ぶ|よぶ|to call
答える|こたえる|to answer
それから|and then; after that
怖い|こわい|scary; afraid
温かい|あたたかい|warm (to the touch)
重要|じゅうよう|important
太い|ふとい|thick; fat
細い|ほそい|thin; slender
薄い|うすい|thin; light; weak (taste)
苦い|にがい|bitter
素晴らしい|すばらしい|wonderful; splendid
丸い|まるい|round
正しい|ただしい|correct; right
珍しい|めずらしい|rare; unusual
恥ずかしい|はずかしい|embarrassed; shy
寂しい|さびしい|lonely
懐かしい|なつかしい|nostalgic
詳しい|くわしい|detailed; knowledgeable
不便|ふべん|inconvenient
特別|とくべつ|special
無理|むり|impossible; unreasonable
安心|あんしん|relief; peace of mind
親切|しんせつ|kind
変|へん|strange; weird
嫌|いや|unpleasant; no way
自由|じゆう|freedom; free
普通|ふつう|normal; ordinary; usually
大好き|だいすき|love; really like
残念|ざんねん|too bad; unfortunate
十分|じゅうぶん|enough; sufficient
はっきり|clearly
必ず|かならず|certainly; without fail
なかなか|quite; not easily
やっと|finally; at last
例えば|たとえば|for example
実は|じつは|actually; to tell the truth|jitsuwa
まず|first of all
さっき|a moment ago; just now
先に|さきに|ahead; first; before
だんだん|gradually
そろそろ|soon; it's about time
ちょうど|exactly; just
大体|だいたい|mostly; roughly
結構|けっこう|quite; fine; no thank you
けれども|however; although
それで|and so; therefore
ところで|by the way
または|or
一日|いちにち|one day; all day
一回|いっかい|once; one time
半分|はんぶん|half
毎朝|まいあさ|every morning
毎晩|まいばん|every night
毎週|まいしゅう|every week
これから|from now on
近く|ちかく|nearby; vicinity
向こう|むこう|over there; the other side
横|よこ|side; beside; horizontal
真ん中|まんなか|centre; middle
後ろ|うしろ|behind; back
角|かど|corner
橋|はし|bridge
建物|たてもの|building
庭|にわ|garden; yard
台所|だいどころ|kitchen
お風呂|おふろ|bath
トイレ|toilet; restroom
階段|かいだん|stairs
池|いけ|pond
島|しま|island
森|もり|forest
石|いし|stone
火|ひ|fire
風|かぜ|wind
風邪|かぜ|a cold (illness)
雲|くも|cloud
星|ほし|star
太陽|たいよう|sun
動物|どうぶつ|animal
鳥|とり|bird
牛|うし|cow
馬|うま|horse
虫|むし|insect; bug
田舎|いなか|countryside
村|むら|village
市|し|city
デパート|department store
スーパー|supermarket
コンビニ|convenience store
喫茶店|きっさてん|cafe; coffee shop
本屋|ほんや|bookstore
顔|かお|face
髪|かみ|hair
歯|は|tooth; teeth
鼻|はな|nose
首|くび|neck
背|せ|height; back
腕|うで|arm
指|ゆび|finger
お腹|おなか|stomach; belly
肩|かた|shoulder
血|ち|blood
熱|ねつ|fever; heat
社会|しゃかい|society
政治|せいじ|politics
経済|けいざい|economy
文化|ぶんか|culture
歴史|れきし|history
科学|かがく|science
数学|すうがく|mathematics
技術|ぎじゅつ|technology; skill
研究|けんきゅう|research
教育|きょういく|education
情報|じょうほう|information
関係|かんけい|relationship; connection
結果|けっか|result
原因|げんいん|cause
影響|えいきょう|influence; effect
状況|じょうきょう|situation; circumstances
場合|ばあい|case; situation
場所|ばしょ|place; location
部分|ぶぶん|part; portion
全体|ぜんたい|whole; entirety
最近|さいきん|recently; lately
将来|しょうらい|future
未来|みらい|future
過去|かこ|past
現在|げんざい|present; now
時代|じだい|era; period
昔|むかし|long ago; old days
戦争|せんそう|war
平和|へいわ|peace
自然|しぜん|nature
環境|かんきょう|environment
地球|ちきゅう|the Earth
国際|こくさい|international
政府|せいふ|government
法律|ほうりつ|law
会話|かいわ|conversation
連絡|れんらく|contact; getting in touch
相談|そうだん|consultation; asking for advice
返事|へんじ|reply; answer
注意|ちゅうい|caution; attention
興味|きょうみ|interest
自信|じしん|confidence
努力|どりょく|effort
成功|せいこう|success
失敗|しっぱい|failure; mistake
間違い|まちがい|mistake; error
変化|へんか|change
可能|かのう|possible
大事|だいじ|important; precious
複雑|ふくざつ|complicated
危険|きけん|danger; dangerous
安全|あんぜん|safety; safe
健康|けんこう|health; healthy
怪我|けが|injury
事故|じこ|accident
事件|じけん|incident; case
火事|かじ|fire (disaster)
地震|じしん|earthquake
台風|たいふう|typhoon
天気予報|てんきよほう|weather forecast
季節|きせつ|season
温度|おんど|temperature
景色|けしき|scenery; view
空気|くうき|air; atmosphere
光|ひかり|light
電気|でんき|electricity; light
機械|きかい|machine
道具|どうぐ|tool
材料|ざいりょう|material; ingredients
品物|しなもの|goods; article
商品|しょうひん|product; goods
値段|ねだん|price
料金|りょうきん|fee; charge
給料|きゅうりょう|salary; pay
番号|ばんごう|number
数|かず|number; amount
数字|すうじ|digit; figure
計画|けいかく|plan
方法|ほうほう|method; way
種類|しゅるい|kind; type
例|れい|example
内容|ないよう|content
文章|ぶんしょう|writing; text
小説|しょうせつ|novel
物語|ものがたり|story; tale
記事|きじ|article
ニュース|news
番組|ばんぐみ|TV programme; show
作品|さくひん|work (of art)
絵|え|picture; painting
葉書|はがき|postcard
切手|きって|stamp
封筒|ふうとう|envelope
住所|じゅうしょ|address
職業|しょくぎょう|occupation; profession
社長|しゃちょう|company president
部長|ぶちょう|department manager
上司|じょうし|boss; superior
社員|しゃいん|employee; staff
事務所|じむしょ|office
工場|こうじょう|factory
受付|うけつけ|reception
会議|かいぎ|meeting; conference
会議室|かいぎしつ|meeting room
書類|しょるい|documents; papers
資料|しりょう|materials; data
メール|email
インターネット|internet
ホームページ|website; homepage
アプリ|app; application
画面|がめん|screen
電池|でんち|battery
カメラ|camera
ラジオ|radio
エアコン|air conditioner
冷蔵庫|れいぞうこ|refrigerator; fridge
洗濯|せんたく|laundry; washing
掃除|そうじ|cleaning
買い物|かいもの|shopping
散歩|さんぽ|walk; stroll
留学|りゅうがく|studying abroad
卒業|そつぎょう|graduation
入学|にゅうがく|entering a school
授業|じゅぎょう|class; lesson
教科書|きょうかしょ|textbook
ノート|notebook
成績|せいせき|grades; results
点|てん|point; score
合格|ごうかく|passing (an exam)
専門|せんもん|speciality; major
先輩|せんぱい|senior (at work or school)
後輩|こうはい|junior (at work or school)
クラス|class
生徒|せいと|pupil; student
お客さん|おきゃくさん|guest; customer
彼氏|かれし|boyfriend
恋人|こいびと|lover; sweetheart
知り合い|しりあい|acquaintance
仲間|なかま|friend; companion
相手|あいて|partner; opponent
近所|きんじょ|neighbourhood
親|おや|parent
祖父|そふ|(my) grandfather
祖母|そぼ|(my) grandmother
歳|さい|years old; age
男性|だんせい|man; male
女性|じょせい|woman; female
人々|ひとびと|people
日本人|にほんじん|Japanese person
アメリカ|America
中国|ちゅうごく|China
韓国|かんこく|South Korea
イギリス|United Kingdom; Britain
外国語|がいこくご|foreign language
発音|はつおん|pronunciation
文法|ぶんぽう|grammar
単語|たんご|word; vocabulary
ひらがな|hiragana
カタカナ|katakana
米|こめ|rice (uncooked)
豚肉|ぶたにく|pork
牛肉|ぎゅうにく|beef
鶏肉|とりにく|chicken (meat)
寿司|すし|sushi
お弁当|おべんとう|boxed lunch; bento
ラーメン|ramen
うどん|udon noodles
みかん|mandarin orange
りんご|apple
バナナ|banana
いちご|strawberry
お菓子|おかし|sweets; snacks
ケーキ|cake
ジュース|juice
ビール|beer
紅茶|こうちゃ|black tea
お湯|おゆ|hot water
氷|こおり|ice
醤油|しょうゆ|soy sauce
食事|しょくじ|meal
食堂|しょくどう|cafeteria; dining hall
メニュー|menu
お皿|おさら|plate; dish
箸|はし|chopsticks
コップ|cup; glass
黄色|きいろ|yellow
緑|みどり|green
茶色|ちゃいろ|brown
シャツ|shirt
ズボン|trousers; pants
スカート|skirt
着物|きもの|kimono
上着|うわぎ|jacket; coat
靴下|くつした|socks
分ける|わける|to divide; to share
足りる|たりる|to be enough
増える|ふえる|to increase
減る|へる|to decrease
比べる|くらべる|to compare
起こる|おこる|to happen; to occur
起こす|おこす|to wake someone up; to cause
届く|とどく|to reach; to be delivered
届ける|とどける|to deliver
建てる|たてる|to build
育てる|そだてる|to raise; to bring up
育つ|そだつ|to grow up
続く|つづく|to continue; to go on
迎える|むかえる|to welcome; to pick up
訪ねる|たずねる|to visit
伝える|つたえる|to tell; to convey
頼む|たのむ|to ask (a favour); to request; to order
断る|ことわる|to refuse; to decline
許す|ゆるす|to forgive; to allow
謝る|あやまる|to apologize
褒める|ほめる|to praise
叱る|しかる|to scold
喜ぶ|よろこぶ|to be happy; to be pleased
驚く|おどろく|to be surprised
悩む|なやむ|to worry; to be troubled
慣れる|なれる|to get used to
間違える|まちがえる|to make a mistake
無くす|なくす|to lose (something)
無くなる|なくなる|to be lost; to run out
亡くなる|なくなる|to pass away
片付ける|かたづける|to tidy up; to put away
包む|つつむ|to wrap
切る|きる|to cut
焼く|やく|to grill; to bake; to burn
混ぜる|まぜる|to mix
注文|ちゅうもん|order (food, goods)
予約|よやく|reservation; booking
案内|あんない|guidance; showing around
紹介|しょうかい|introduction
招待|しょうたい|invitation
出発|しゅっぱつ|departure
到着|とうちゃく|arrival
遅刻|ちこく|being late
参加|さんか|participation
利用|りよう|use; utilization
運転|うんてん|driving
売り場|うりば|sales floor; counter
触る|さわる|to touch
投げる|なげる|to throw
拾う|ひろう|to pick up
捨てる|すてる|to throw away
掛ける|かける|to hang; to make (a phone call)
掛かる|かかる|to take (time, money); to hang
飾る|かざる|to decorate
磨く|みがく|to polish; to brush (teeth)
浴びる|あびる|to take (a shower)
燃える|もえる|to burn
光る|ひかる|to shine; to glow
咲く|さく|to bloom
晴れる|はれる|to clear up (weather)
曇る|くもる|to become cloudy
吹く|ふく|to blow
濡れる|ぬれる|to get wet
乾く|かわく|to dry; to get dry
晴れ|はれ|sunny weather
曇り|くもり|cloudy weather
倒れる|たおれる|to fall over; to collapse
逃げる|にげる|to run away; to escape
隠れる|かくれる|to hide
守る|まもる|to protect; to keep (a promise)
戦う|たたかう|to fight
勝つ|かつ|to win
負ける|まける|to lose (a game)
得る|える|to get; to obtain
受ける|うける|to receive; to take (an exam)
表す|あらわす|to express; to show
現れる|あらわれる|to appear
加える|くわえる|to add
進む|すすむ|to advance; to go forward
通る|とおる|to pass through; to go along
通う|かよう|to commute; to attend regularly
過ごす|すごす|to spend (time)
暮らす|くらす|to live; to make a living
楽しむ|たのしむ|to enjoy
願う|ねがう|to wish; to hope
愛する|あいする|to love
深い|ふかい|deep
浅い|あさい|shallow
固い|かたい|hard; firm
柔らかい|やわらかい|soft
大きな|おおきな|big; large
小さな|ちいさな|small; little
ひどい|terrible; cruel
偉い|えらい|great; admirable; important
賢い|かしこい|smart; wise
うまい|skilful; tasty
まずい|bad-tasting; awkward
真面目|まじめ|serious; diligent
丁寧|ていねい|polite; careful
失礼|しつれい|rude; impolite
適当|てきとう|suitable; half-hearted
立派|りっぱ|splendid; fine
素敵|すてき|lovely; wonderful
幸せ|しあわせ|happiness; happy
不思議|ふしぎ|mysterious; strange
確か|たしか|certain; if I remember correctly
急|きゅう|sudden; urgent
楽|らく|easy; comfortable
得意|とくい|good at; strong point
苦手|にがて|weak at; not good with
全て|すべて|all; everything
他|ほか|other; another
別|べつ|separate; different
以上|いじょう|more than; that's all
以下|いか|less than; below
以外|いがい|except; other than
間|あいだ|between; during
周り|まわり|surroundings; around
辺り|あたり|area; vicinity
側|そば|near; beside
先|さき|ahead; tip; previous
始め|はじめ|beginning; start
終わり|おわり|end
途中|とちゅう|on the way; midway
反対|はんたい|opposite; opposition
倍|ばい|double; times
回|かい|times (counter)
度|ど|degree; times
番|ばん|number; turn
いってらっしゃい|have a good day; see you later
お帰りなさい|おかえりなさい|welcome home
お疲れ様|おつかれさま|thanks for your hard work
お元気ですか|おげんきですか|how are you?|ogenki desu ka
失礼します|しつれいします|excuse me (entering or leaving)
ちょっと待って|ちょっとまって|wait a moment
そうですね|that's right; let me see|sou desu ne
では|well then|dewa
さあ|well; come on
ねえ|hey; you know
えっと|um; let me see
こう|like this; this way
そう|so; like that
ああ|oh; like that
あんな|that kind of
まで|until; up to
から|from; because
しか|only (with negative)
ずつ|each; at a time
ばかり|only; just; nothing but
豚|ぶた|pig
熊|くま|bear
猿|さる|monkey
ねずみ|mouse; rat
湖|みずうみ|lake
波|なみ|wave
砂|すな|sand
草|くさ|grass
葉|は|leaf
桜|さくら|cherry blossom
土|つち|soil; earth
夕方|ゆうがた|evening; dusk
夜中|よなか|middle of the night
今夜|こんや|tonight
一昨日|おととい|the day before yesterday
明後日|あさって|the day after tomorrow
毎月|まいつき|every month
毎年|まいとし|every year
正月|しょうがつ|New Year
夏休み|なつやすみ|summer vacation
祭り|まつり|festival
ベッド|bed
布団|ふとん|futon
棚|たな|shelf
箱|はこ|box
壁|かべ|wall
床|ゆか|floor
屋根|やね|roof
玄関|げんかん|entrance hall; front door
ゴミ|ごみ|rubbish; trash
鏡|かがみ|mirror
袋|ふくろ|bag; sack
糸|いと|thread
現金|げんきん|cash
お釣り|おつり|change (money)
貯金|ちょきん|savings
船|ふね|ship; boat
道路|どうろ|road
信号|しんごう|traffic light
交差点|こうさてん|intersection
駐車場|ちゅうしゃじょう|car park; parking lot
線|せん|line
乗り換え|のりかえ|transfer (trains)
席|せき|seat
涙|なみだ|tears
笑顔|えがお|smiling face; smile
看護師|かんごし|nurse
歯医者|はいしゃ|dentist
具合|ぐあい|condition; health
調子|ちょうし|condition; shape
選手|せんしゅ|player; athlete
歌手|かしゅ|singer
作家|さっか|writer; author
運転手|うんてんしゅ|driver
犯人|はんにん|criminal; culprit
いらっしゃる|to come; to go; to be (honorific)
おっしゃる|to say (honorific)
伺う|うかがう|to visit; to ask (humble)
一度|いちど|once; one time
一生|いっしょう|whole life; lifetime
全員|ぜんいん|all members; everyone
両方|りょうほう|both
おかしい|funny; strange
美しい|うつくしい|beautiful
酸っぱい|すっぱい|sour
熱い|あつい|hot (to the touch)
厚い|あつい|thick
大人しい|おとなしい|quiet; well-behaved
激しい|はげしい|intense; violent
厳しい|きびしい|strict; severe
親しい|したしい|close; intimate (friends)
細かい|こまかい|small; detailed
面倒|めんどう|troublesome; bother
退屈|たいくつ|boring; bored
正直|しょうじき|honest
窓口|まどぐち|counter; window (at a bank etc.)
交番|こうばん|police box
映画館|えいがかん|cinema; movie theatre
美術館|びじゅつかん|art museum
博物館|はくぶつかん|museum
お寺|おてら|temple
神社|じんじゃ|shrine
`;

  return parseWordLines(RAW);
})();
