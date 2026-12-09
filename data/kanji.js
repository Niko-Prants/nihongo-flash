// Common kanji (roughly JLPT N5 plus a few N4), in a beginner-friendly order.
// Format: kanji | meanings (;) | on'yomi (space) | kun'yomi (space, '.' marks okurigana) | example word:reading:meaning
'use strict';

const KANJI = `
一|one|イチ イツ|ひと ひと.つ|一つ:ひとつ:one (thing)
二|two|ニ|ふた ふた.つ|二人:ふたり:two people
三|three|サン|み みっ.つ|三月:さんがつ:March
四|four|シ|よ よん よっ.つ|四時:よじ:four o'clock
五|five|ゴ|いつ いつ.つ|五分:ごふん:five minutes
六|six|ロク|む むっ.つ|六月:ろくがつ:June
七|seven|シチ|なな なな.つ|七日:なのか:the seventh day
八|eight|ハチ|や やっ.つ|八百屋:やおや:greengrocer
九|nine|キュウ ク|ここの ここの.つ|九時:くじ:nine o'clock
十|ten|ジュウ|とお|十分:じゅうぶん:enough
百|hundred|ヒャク||三百:さんびゃく:three hundred
千|thousand|セン|ち|千円:せんえん:1000 yen
万|ten thousand|マン バン||一万:いちまん:ten thousand
円|yen; circle|エン|まる.い|百円:ひゃくえん:100 yen
日|day; sun|ニチ ジツ|ひ か|日本:にほん:Japan
月|month; moon|ゲツ ガツ|つき|月曜日:げつようび:Monday
火|fire|カ|ひ|火曜日:かようび:Tuesday
水|water|スイ|みず|水曜日:すいようび:Wednesday
木|tree; wood|モク ボク|き|木曜日:もくようび:Thursday
金|gold; money|キン コン|かね|お金:おかね:money
土|earth; soil|ド ト|つち|土曜日:どようび:Saturday
年|year|ネン|とし|今年:ことし:this year
時|time; hour|ジ|とき|時間:じかん:time
分|minute; part; understand|ブン フン ブ|わ.かる わ.ける|五分:ごふん:five minutes
半|half|ハン|なか.ば|半分:はんぶん:half
今|now|コン キン|いま|今日:きょう:today
週|week|シュウ||今週:こんしゅう:this week
毎|every|マイ||毎日:まいにち:every day
午|noon|ゴ||午後:ごご:afternoon
前|before; front|ゼン|まえ|名前:なまえ:name
後|after; behind|ゴ コウ|あと うし.ろ のち|午後:ごご:afternoon
上|up; above|ジョウ|うえ あ.がる のぼ.る|上手:じょうず:skilled
下|down; below|カ ゲ|した さ.がる くだ.さい|下手:へた:unskilled
中|middle; inside|チュウ|なか|中国:ちゅうごく:China
外|outside|ガイ ゲ|そと ほか|外国:がいこく:foreign country
右|right|ウ ユウ|みぎ|右手:みぎて:right hand
左|left|サ|ひだり|左手:ひだりて:left hand
東|east|トウ|ひがし|東京:とうきょう:Tokyo
西|west|セイ サイ|にし|関西:かんさい:Kansai region
南|south|ナン|みなみ|南口:みなみぐち:south exit
北|north|ホク|きた|北海道:ほっかいどう:Hokkaido
人|person|ジン ニン|ひと|日本人:にほんじん:Japanese person
男|man; male|ダン ナン|おとこ|男の子:おとこのこ:boy
女|woman; female|ジョ ニョ|おんな め|女の子:おんなのこ:girl
子|child|シ ス|こ|子供:こども:child
父|father|フ|ちち|お父さん:おとうさん:father
母|mother|ボ|はは|お母さん:おかあさん:mother
友|friend|ユウ|とも|友達:ともだち:friend
名|name|メイ ミョウ|な|名前:なまえ:name
目|eye|モク|め|目的:もくてき:purpose
口|mouth|コウ ク|くち|入口:いりぐち:entrance
耳|ear|ジ|みみ|耳鼻科:じびか:ENT clinic
手|hand|シュ|て|上手:じょうず:skilled
足|foot; leg; enough|ソク|あし た.りる|足りる:たりる:to be enough
体|body|タイ テイ|からだ|体重:たいじゅう:body weight
山|mountain|サン|やま|富士山:ふじさん:Mount Fuji
川|river|セン|かわ|川口:かわぐち:river mouth
田|rice field|デン|た|田中:たなか:Tanaka (name)
天|heaven; sky|テン|あま|天気:てんき:weather
気|spirit; air; mood|キ ケ||元気:げんき:healthy
雨|rain|ウ|あめ|大雨:おおあめ:heavy rain
花|flower|カ|はな|花火:はなび:fireworks
空|sky; empty|クウ|そら あ.く から|空港:くうこう:airport
大|big|ダイ タイ|おお おお.きい|大学:だいがく:university
小|small|ショウ|ちい.さい こ お|小学校:しょうがっこう:elementary school
高|tall; expensive|コウ|たか.い|高校:こうこう:high school
安|cheap; safe|アン|やす.い|安心:あんしん:relief
長|long; leader|チョウ|なが.い|社長:しゃちょう:company president
新|new|シン|あたら.しい|新聞:しんぶん:newspaper
古|old|コ|ふる.い|中古:ちゅうこ:secondhand
白|white|ハク ビャク|しろ しろ.い|白い:しろい:white
赤|red|セキ|あか あか.い|赤ちゃん:あかちゃん:baby
青|blue|セイ|あお あお.い|青い:あおい:blue
多|many|タ|おお.い|多分:たぶん:probably
少|few; a little|ショウ|すく.ない すこ.し|少し:すこし:a little
本|book; origin|ホン|もと|日本:にほん:Japan
学|study; learning|ガク|まな.ぶ|学生:がくせい:student
校|school|コウ||学校:がっこう:school
生|life; birth|セイ ショウ|い.きる う.まれる なま|先生:せんせい:teacher
先|ahead; previous|セン|さき|先週:せんしゅう:last week
語|language; word|ゴ|かた.る|日本語:にほんご:Japanese language
文|sentence; writing|ブン モン|ふみ|文化:ぶんか:culture
字|character; letter|ジ|あざ|漢字:かんじ:kanji
国|country|コク|くに|外国:がいこく:foreign country
会|meet; meeting|カイ エ|あ.う|会社:かいしゃ:company
社|company; shrine|シャ|やしろ|会社:かいしゃ:company
店|shop|テン|みせ|店員:てんいん:shop clerk
駅|station|エキ||駅前:えきまえ:in front of the station
道|road; way|ドウ|みち|水道:すいどう:water supply
車|car; vehicle|シャ|くるま|電車:でんしゃ:train
電|electricity|デン||電話:でんわ:telephone
話|talk; story|ワ|はな.す はなし|電話:でんわ:telephone
見|see; look|ケン|み.る み.せる|見物:けんぶつ:sightseeing
聞|hear; listen; ask|ブン モン|き.く|新聞:しんぶん:newspaper
読|read|ドク|よ.む|読書:どくしょ:reading books
書|write|ショ|か.く|辞書:じしょ:dictionary
言|say; word|ゲン ゴン|い.う こと|言葉:ことば:word; language
食|eat; food|ショク|た.べる く.う|食事:しょくじ:meal
飲|drink|イン|の.む|飲み物:のみもの:drink
行|go; conduct|コウ ギョウ|い.く おこな.う|旅行:りょこう:travel
来|come|ライ|く.る|来年:らいねん:next year
出|exit; leave|シュツ|で.る だ.す|出口:でぐち:exit
入|enter|ニュウ|はい.る い.れる|入口:いりぐち:entrance
休|rest|キュウ|やす.む|休日:きゅうじつ:holiday
買|buy|バイ|か.う|買い物:かいもの:shopping
立|stand|リツ|た.つ|国立:こくりつ:national
何|what|カ|なに なん|何時:なんじ:what time
私|I; private|シ|わたし|私立:しりつ:private (school)
家|house; family|カ ケ|いえ うち|家族:かぞく:family
物|thing|ブツ モツ|もの|食べ物:たべもの:food
事|matter; thing|ジ|こと|仕事:しごと:work
思|think|シ|おも.う|思い出:おもいで:memory
自|self|ジ シ|みずか.ら|自分:じぶん:oneself
間|interval; between|カン ケン|あいだ ま|時間:じかん:time
同|same|ドウ|おな.じ|同時:どうじ:simultaneous
明|bright|メイ ミョウ|あか.るい あ.ける|明日:あした:tomorrow
作|make|サク サ|つく.る|作品:さくひん:work (of art)
`.trim().split('\n').map(line => {
  const [kanji, meaning, on, kun, ex] = line.split('|');
  const [exWord, exKana, exMeaning] = (ex || '').split(':');
  return {
    id: 'kj:' + kanji, kanji, meaning,
    on: on ? on.split(' ') : [],
    kun: kun ? kun.split(' ') : [],
    ex: exWord ? { word: exWord, kana: exKana, meaning: exMeaning } : null,
  };
});
