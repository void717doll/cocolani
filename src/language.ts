const key = 'cocolani.language'

function readLanguage() {
  try {
    return localStorage.getItem(key) === 'ar'
  } catch {
    return false
  }
}

export const arabic = readLanguage()

export function toggleLanguage() {
  try {
    localStorage.setItem(key, arabic ? 'en' : 'ar')
    location.reload()
  } catch {
    alert(t('Allow browser storage to change languages.'))
  }
}

const labels: Record<string, string> = {
  'Allow browser storage to change languages.': 'اسمح بالتخزين في المتصفح لتغيير اللغة.',
  'Cocolani Island': 'جزيرة كوكولاني',
  'Island activities': 'أنشطة الجزيرة',
  'Island map': 'خريطة الجزيرة',
  'Close map': 'إغلاق الخريطة',
  'You are here': 'أنت هنا',
  Players: 'اللاعبون', Battle: 'المعركة', Actions: 'الأفعال', Quality: 'الجودة', Rewards: 'المكافآت',
  'Chat history': 'سجل الدردشة', 'Quick chat': 'دردشة سريعة', 'Highlight objects': 'إظهار العناصر التفاعلية',
  'Island artwork': 'رسومات الجزيرة', 'Interface icons': 'أيقونات الواجهة', 'Game and panel symbols': 'صور الألعاب واللوحات',
  'island interface sprites': 'صور واجهة الجزيرة', 'search by name or frame': 'البحث بالاسم أو الإطار',
  Menu: 'القائمة', Login: 'تسجيل الدخول', 'Choose your character': 'اختر شخصيتك',
  Profile: 'الملف الشخصي', Inventory: 'الحقيبة', Home: 'المنزل', Map: 'الخريطة',
  Wave: 'تلويح', Activities: 'الأنشطة', Sound: 'الصوت', Travel: 'السفر', Help: 'المساعدة',
  'Sound on': 'الصوت مفعّل', 'Sound off': 'الصوت متوقف', Fullscreen: 'ملء الشاشة',
  'Turn sound on': 'تشغيل الصوت', 'Mute sound': 'كتم الصوت',
  chest: 'الصندوق', hut: 'الكوخ', 'temple door': 'باب المعبد', 'the temple door is open!': 'فُتح باب المعبد!',
  'Collect gem': 'اجمع الجوهرة', 'Quest journal': 'سجل المهام', Arcade: 'الألعاب',
  'Say something in this room': 'اكتب رسالة في هذه الغرفة', Say: 'إرسال',
  'Click to walk. Click a character to talk. Use the map to travel, the purse to shop, and the yellow star for games. Arrow keys scroll.':
    'انقر للمشي أو على شخصية للتحدث معها. استخدم الخريطة للسفر والحقيبة للتسوق والنجمة الصفراء للألعاب. حرّك المشهد بمفاتيح الأسهم.',
  'Yeknom village homes': 'منازل قرية يكنوم', 'Yeknom home': 'منزل يكنوم',
  'Huhu village homes': 'منازل قرية هوهو', 'Huhu home': 'منزل هوهو',
  Jungle: 'الغابة', 'Jungle Room': 'غرفة الغابة', 'Jungle Bridge': 'جسر الغابة',
  'Jungle Furniture': 'أثاث الغابة', 'Jungle Swimming': 'مسبح الغابة',
  'Jungle Leisure Outlet': 'متجر الترفيه', 'Jungle Lighthouse': 'منارة الغابة',
  'Jungle Pathway': 'طريق الغابة', 'Jungle Temple': 'معبد الغابة',
  'Jungle Corridor': 'ممر الغابة', 'Jungle Turn': 'منعطف الغابة', 'Jungle Centre': 'وسط الغابة',
  'Marbles arena': 'ساحة الكرات', 'Marbles Game': 'لعبة الكرات', 'Battle Zone': 'ساحة القتال',
  'Summer Beach': 'شاطئ الصيف', 'Tutorial Island': 'جزيرة التدريب',
  'Volcano Bridge': 'جسر البركان', 'Volcano Furniture': 'أثاث البركان',
  'Volcano Junkyard': 'ساحة الخردة', 'Volcano Leisure': 'منتزه البركان',
  'Volcano Mountain': 'جبل البركان', 'Volcano Pathway': 'طريق البركان',
  'Volcano Temple': 'معبد البركان', 'Volcano Tunnel': 'نفق البركان', 'Volcano Centre': 'وسط البركان',
  'Crystal caves': 'كهوف البلور', 'Cactus search': 'البحث عن الصبار',
  'Cog calamity': 'لغز التروس', 'Huhu gem swap': 'جواهر هوهو', Glue: 'الغراء',
  'Hover race': 'سباق التحليق', 'Huhu river': 'نهر هوهو', 'Sheep shelter': 'مأوى الخراف',
  Invaders: 'الغزاة', Jumping: 'القفز', Mahjongg: 'ماجونغ', Tower: 'البرج',
  'Lava tube': 'أنبوب الحمم', Coconut: 'جوز الهند', Fishing: 'الصيد',
  'Yeknom gem swap': 'جواهر يكنوم', Marbles: 'الكرات', 'Temple puzzle': 'لغز المعبد',
  'Yeknom river': 'نهر يكنوم', 'Island battle': 'معركة الجزيرة', Backgammon: 'الطاولة',
  Restart: 'إعادة البدء', 'Play again': 'العب مجددًا', 'Loading…': 'جار التحميل…',
  'Game over': 'انتهت اللعبة', 'You won! +25 coins': 'فزت! 25 عملة إضافية',
  'Could not load the game artwork. Close and try again.': 'تعذّر تحميل صور اللعبة. أغلقها وحاول مجددًا.',
  Yeknom: 'يكنوم', Huhu: 'هوهو', Guest: 'زائر', 'Island account': 'حساب الجزيرة',
  'Players & mail': 'اللاعبون والبريد', 'Sign in / Register': 'دخول أو تسجيل',
  'Player name': 'اسم اللاعب', 'Password (8+ characters)': 'كلمة المرور (8 أحرف على الأقل)',
  'Local server only. Choose a new password for this island.': 'خادم محلي فقط. اختر كلمة مرور جديدة لهذه الجزيرة.',
  'Start the local game server and reload to sign in.': 'شغّل خادم اللعبة المحلي وأعد تحميل الصفحة للدخول.',
  'Sign in': 'دخول', Register: 'تسجيل', 'Sign out': 'تسجيل الخروج',
  'Refresh online players': 'تحديث قائمة المتصلين', 'Message or report': 'رسالة أو بلاغ',
  'Add friend': 'إضافة صديق', 'Remove friend': 'إزالة صديق', 'Send mail': 'إرسال رسالة',
  Trade: 'تبادل', Block: 'حظر', Report: 'إبلاغ', 'Accept trade': 'قبول التبادل',
  'Cancel trade': 'إلغاء التبادل', 'Delete mail': 'حذف الرسالة', Game: 'اللعبة',
  'High scores': 'أعلى النتائج', 'Back in guest mode': 'عدت كزائر',
  'New activity · open Profile → Players & mail': 'نشاط جديد · افتح الملف الشخصي ثم اللاعبين والبريد',
  'No other players online': 'لا يوجد لاعبون آخرون متصلون',
  'Each player needs an item the other doesn’t own.': 'يحتاج كل لاعب إلى غرض لا يملكه الآخر.',
  Give: 'تقدّم', Receive: 'تستلم', 'Offer trade': 'اقتراح تبادل', 'No scores yet.': 'لا توجد نتائج بعد.',
  Join: 'انضمام', Decline: 'رفض', 'Your opponent left the match.': 'غادر خصمك المباراة.',
  'Invitation declined.': 'رُفضت الدعوة.', 'Invitation sent.': 'أُرسلت الدعوة.',
  'Invitation expired.': 'انتهت صلاحية الدعوة.', 'Player unavailable.': 'اللاعب غير متاح.',
  'Sign in first.': 'سجّل الدخول أولاً.', 'Already in a match.': 'أنت في مباراة بالفعل.',
  'Please wait before sending another message.': 'انتظر قبل إرسال رسالة أخرى.',
  Shop: 'المتجر', 'Jungle market': 'سوق الغابة', 'Volcano market': 'سوق البركان',
  'Island traders': 'تجّار الجزيرة', 'My bag': 'حقيبتي', Close: 'إغلاق', 'Item type': 'نوع الغرض',
  'All items': 'كل الأغراض', Hats: 'القبعات', Hair: 'الشعر', Handhelds: 'أغراض يدوية',
  Decor: 'الأثاث', 'Pack up': 'إعادة للحقيبة', 'Place at home': 'ضع في المنزل',
  Remove: 'خلع', Equip: 'ارتداء', 'No items in this category.': 'لا توجد أغراض في هذه الفئة.',
  'Your bag is empty. Visit a shop to pick up your first item.': 'حقيبتك فارغة. زر المتجر لشراء أول غرض.',
  'captain hat': 'قبعة القبطان',
  'viking horns': 'قرنا الفايكنغ',
  'pink tiara': 'تاج وردي',
  'leaf wreath': 'إكليل أوراق',
  'sailor cap': 'قبعة بحّار',
  'sun hat': 'قبعة شمس',
  'pirate hat': 'قبعة قرصان',
  'flower crown': 'تاج زهور',
  'royal crown': 'تاج ملكي',
  'green cap': 'قبعة خضراء',
  'chef hat': 'قبعة طاهٍ',
  'red tiara': 'تاج أحمر',
  'feather crown': 'تاج ريش',
  'carnival mask': 'قناع المهرجان',
  'fez': 'طربوش',
  'flame horns': 'قرنا اللهب',
  'red helmet': 'خوذة حمراء',
  'gold ears': 'أذنان ذهبيتان',
  'headband': 'عصابة رأس',
  'blue helmet': 'خوذة زرقاء',
  'rose turban': 'عمامة وردية',
  'turquoise crown': 'تاج فيروزي',
  'explorer hat': 'قبعة مستكشف',
  'star charm': 'تميمة نجمة',
  'skull mask': 'قناع جمجمة',
  'leaf crown': 'تاج أوراق',
  'sunrise cap': 'قبعة الشروق',
  'blue turban': 'عمامة زرقاء',
  'blue feathers': 'ريش أزرق',
  'shell band': 'عصابة أصداف',
  'ram horns': 'قرنا كبش',
  'plum cap': 'قبعة برقوقية',
  'gold helmet': 'خوذة ذهبية',
  'straw hat': 'قبعة قش',
  'blue top hat': 'قبعة عالية زرقاء',
  'sand hat': 'قبعة رملية',
  'holly wreath': 'إكليل البهشية',
  'berry band': 'عصابة التوت',
  'lime cap': 'قبعة ليمونية',
  'sky cap': 'قبعة سماوية',
  'pink straw hat': 'قبعة قش وردية',
  'striped crown': 'تاج مخطط',
  'ivory hood': 'غطاء عاجي',
  'white turban': 'عمامة بيضاء',
  'gold top hat': 'قبعة عالية ذهبية',
  'winged crown': 'تاج مجنّح',
  'gold quiff': 'خصلة ذهبية',
  'blonde bun': 'كعكة شقراء',
  'pineapple': 'أناناس',
  'blonde locks': 'خصلات شقراء',
  'black curls': 'شعر أسود مجعّد',
  'blue spikes': 'شعر أزرق مدبب',
  'black spikes': 'شعر أسود مدبب',
  'red bob': 'شعر أحمر قصير',
  'gold bob': 'شعر ذهبي قصير',
  'sunshine fringe': 'غرّة شمسية',
  'pink key': 'مفتاح وردي',
  'torch': 'شعلة',
  'wooden spoon': 'ملعقة خشبية',
  'green comb': 'مشط أخضر',
  'purple comb': 'مشط أرجواني',
  'beach ball': 'كرة شاطئ',
  'net': 'شبكة',
  'emerald': 'زمردة',
  'ruby': 'ياقوتة',
  'red key': 'مفتاح أحمر',
  'blue spatula': 'ملعقة زرقاء',
  'coconut': 'جوز هند',
  'sun shield': 'درع الشمس',
  'fire shield': 'درع النار',
  'twig': 'غصن',
  'paintbrush': 'فرشاة رسم',
  'gold balloon': 'بالون ذهبي',
  'blue balloon': 'بالون أزرق',
  'green balloon': 'بالون أخضر',
  'pink balloon': 'بالون وردي',
  'red balloon': 'بالون أحمر',
  'purple balloon': 'بالون أرجواني',
  'flower balloon': 'بالون زهرة',
  'jade bag': 'حقيبة يشمية',
  'lime bag': 'حقيبة ليمونية',
  'red bag': 'حقيبة حمراء',
  'round mirror': 'مرآة مستديرة',
  'potted palm': 'نخلة في أصيص',
  'wooden chair': 'كرسي خشبي',
  'gold chair': 'كرسي ذهبي',
  'television': 'تلفاز',
  'bamboo tv': 'تلفاز خيزراني',
  'driftwood sofa': 'أريكة خشبية',
  'bamboo sofa': 'أريكة خيزرانية',
  'carved post': 'عمود منحوت',
  'clay vase': 'مزهرية فخارية',
  'stone table': 'طاولة حجرية',
  'pizza table': 'طاولة بيتزا',
  'tree trunk': 'جذع شجرة',
  'aquarium': 'حوض سمك',
  'black fence': 'سياج أسود',
  'bamboo fence': 'سياج خيزراني',
  'bookshelf': 'رف كتب',
  'cabinet': 'خزانة',
  'slate fence': 'سياج صخري',
  'red fence': 'سياج أحمر',
  'drum': 'طبل',
  'red drum': 'طبل أحمر',
  'armchair': 'كرسي بذراعين',
  'red armchair': 'كرسي أحمر بذراعين',
  'stone drawers': 'أدراج حجرية',
  'red drawers': 'أدراج حمراء',
  'stone sofa': 'أريكة حجرية',
  'red sofa': 'أريكة حمراء',
  'barrel': 'برميل',
  'display case': 'خزانة عرض',
  'crystal ball': 'كرة بلورية',
  'lava lamp': 'مصباح حمم',
  'sun rug': 'سجادة الشمس',
  'diamond rug': 'سجادة الماس',
  'round table': 'طاولة مستديرة',
  'red table': 'طاولة حمراء',
  'floor lamp': 'مصباح أرضي',
  'plasma tv': 'تلفاز بلازما',
  'red tv': 'تلفاز أحمر',
  'ash pot': 'وعاء رماد',
  'red pot': 'وعاء أحمر',
  'spotted rug': 'سجادة منقطة',
  'wooden drawers': 'أدراج خشبية',
  'green rug': 'سجادة خضراء',
  'bamboo lamp': 'مصباح خيزراني',
  'umbrella stand': 'حامل مظلات',
  'owl carving': 'منحوتة بومة',
  'cat carving': 'منحوتة قط',
  'green clock': 'ساعة خضراء',
  'wood clock': 'ساعة خشبية',
  'purple statue': 'تمثال أرجواني',
  'blue statue': 'تمثال أزرق',
  'wood statue': 'تمثال خشبي',
  'blue sofa': 'أريكة زرقاء',
  'blue chair': 'كرسي أزرق',
  'log couch': 'أريكة جذوع',
  'green chair': 'كرسي أخضر',
  'grey chair': 'كرسي رمادي',
  'teal chair': 'كرسي فيروزي',
  'garden bench': 'مقعد حديقة',
  'rose bench': 'مقعد وردي',
  'sun poster': 'ملصق الشمس',
  'palm poster': 'ملصق نخلة',
  'fire poster': 'ملصق النار',
  'tapestry': 'نسيج جداري',
  'green curtains': 'ستائر خضراء',
  'red curtains': 'ستائر حمراء',
  'blue curtains': 'ستائر زرقاء',
  'vine curtains': 'ستائر كروم',
  'palm curtains': 'ستائر نخيل',
  'festival curtains': 'ستائر المهرجان',
  'orange curtains': 'ستائر برتقالية',
  'silk curtains': 'ستائر حريرية',
  'Change password': 'تغيير كلمة المرور',
  'Username already exists. Please choose another username.': 'اسم المستخدم موجود بالفعل. اختر اسمًا آخر.',
  'No email address is permitted as a username.': 'لن يتم قبول اسم مستخدم يحتوى على عنوان بريد الكترونى',
  'Invalid characters in username. Please use only standard characters, no spaces are permitted': 'استخدم الحروف والأرقام والشرطة السفلية فقط دون مسافات.',
  'Problem submitting your registration': 'مشكلة تقديم التسجيل',
  'Name already in use.': 'هذا الاسم مستخدم بالفعل.', 'Unable to sign in.': 'تعذّر تسجيل الدخول.',
  'Use a password of 8–128 characters.': 'استخدم كلمة مرور من ٨ إلى ١٢٨ حرفًا.',
  'Please wait before trying again.': 'انتظر قبل المحاولة مرة أخرى.',
  Friend: 'صديق', 'Accept friend': 'قبول الصداقة', Online: 'متصل', Unblock: 'رفع الحظر عن',
  'Signed in as': 'تم تسجيل الدخول باسم', 'Trade with': 'تبادل مع',
  'wooden plank': 'لوح خشبي', paddle: 'مجداف', leaf: 'ورقة', vine: 'كرمة',
  captain: 'القبطان', raft: 'الطوف', 'sail to jungle village': 'أبحر إلى قرية الغابة',
  'raft ready! tap it on the south shore to sail.': 'الطوف جاهز! انقر عليه عند الشاطئ الجنوبي للإبحار.',
  'tap the raft on the south shore to sail to jungle village': 'انقر على الطوف عند الشاطئ الجنوبي للإبحار إلى قرية الغابة.',
  '+15 coins · Daily bonus +100!': '١٥ عملة · مكافأة يومية ١٠٠ عملة!',
  'pour six jars in recipe order, then tap the bowl to stir. tap a poured drop to undo.':
    'أضف ست جرعات بترتيب الوصفة ثم انقر على الوعاء للخلط. انقر على قطرة لإزالتها.',
  'drag the moving gears onto the right grid in order, 1–16 from top left.':
    'اسحب التروس المتحركة إلى الشبكة اليمنى من ١ إلى ١٦ بدءًا من أعلى اليسار.',
  'tap to cast. catch the required fish before time runs out. electric eels stun the hook.':
    'انقر لرمي الصنارة. اصطد العدد المطلوب قبل نفاد الوقت. احذر الثعابين الكهربائية التي تعطّل الصنارة.',
  'tap to launch the claw. reach the crystal target before time runs out. stones slow you down.':
    'انقر لإطلاق المخلب. اجمع البلورات المطلوبة قبل نفاد الوقت. الصخور تبطئك.',
  'match three before the red gate. tap to shoot. tap the cannon or press space to swap.':
    'طابق ثلاث كرات قبل البوابة الحمراء. انقر للتصويب. انقر على المدفع أو اضغط مفتاح المسافة لتبديل الكرة.',
  'drag up toward your opponent and release to throw. choose a weapon below.':
    'اختر سلاحًا من الأسفل ثم اسحب لأعلى باتجاه خصمك وأفلت للرمي.',
  'drag to aim and fire, or use left/right and space. shoot the gold star and catch upgrades.':
    'اسحب للتصويب والإطلاق أو استخدم سهمي اليمين واليسار ومفتاح المسافة. أصب النجمة الذهبية والتقط التحسينات.',
  'match the lowest arrow using the arrow keys or buttons. mistakes freeze you briefly.':
    'طابق السهم الأدنى بمفاتيح الأسهم أو الأزرار. الخطأ يوقفك للحظات.',
  'guide the coconut across the logs to the star. avoid the red patrol and keep crossing.':
    'حرّك جوزة الهند عبر الجذوع إلى النجمة. تجنّب الدورية الحمراء وواصل العبور.',
  'hold up to race. left/right steer inward/outward, or drag along the track. beat both rivals over 3, 5 and 10 laps. avoid rocks.':
    'اضغط باستمرار على السهم العلوي للسباق. اتجه يسارًا للداخل ويمينًا للخارج أو اسحب على المضمار. اهزم منافسيك في ٣ و٥ و١٠ لفات وتجنّب الصخور.',
  'tap to place or rotate six arrows. guide sheep into the star from below. avoid gas and mines. ten losses end play.':
    'انقر لوضع ستة أسهم أو تدويرها. وجّه الخراف إلى النجمة من الأسفل. تجنّب الغاز والألغام. تنتهي اللعبة بخسارة عشرة خراف.',
  'drag coconuts to the left basket and bombs to the right. only missed bombs cost lives.':
    'اسحب جوز الهند إلى السلة اليسرى والقنابل إلى اليمنى. تخسر حياة فقط عند تفويت قنبلة.',
  'ivory moves 24 → 1, red 1 → 24. tap a checker then a lit point. enter from the bar first. bear off in the last six.':
    'يتحرك العاجي من ٢٤ إلى ١ والأحمر من ١ إلى ٢٤. انقر على حجر ثم خانة مضيئة. أعد الأحجار المحجوزة أولًا وأخرج أحجارك من آخر ست خانات.',
  'move the stack to the right peg. tap two pegs to move a ring onto a larger one.':
    'انقل الحلقات إلى العمود الأيمن. انقر على عمودين لنقل حلقة فوق أخرى أكبر منها.',
  'tap a tile or use arrow keys to slide it into the gap. restore the picture in number order.':
    'انقر على قطعة أو استخدم الأسهم لتحريكها إلى الفراغ. رتّب الأرقام لإكمال الصورة.',
  'uncover safe sand. numbers count nearby cacti. hold shift or toggle flag mode to mark danger.':
    'اكشف الرمل الآمن. تشير الأرقام إلى عدد نباتات الصبار المجاورة. اضغط مطولًا على Shift أو فعّل وضع الأعلام لتحديد الخطر.',
  'turn the pipes to carry lava from the bottom vent into every tile. complete four networks.':
    'أدر الأنابيب لنقل الحمم من الفتحة السفلية إلى كل الخانات. أكمل أربع شبكات.',
  'match symbols of the same suit. clear the top and one side of each tile. hints cost 60 seconds.':
    'طابق الرموز من المجموعة نفسها. يجب أن يكون أعلى القطعة وأحد جانبيها خاليين. كل تلميح يكلّف ٦٠ ثانية.',
  'swap neighboring gems to line up three or more. fill the bar for a level bonus before it runs out.':
    'بدّل جوهرتين متجاورتين لصفّ ثلاث جواهر أو أكثر. املأ الشريط قبل نفاده لتحصل على مكافأة المستوى.',
  'you are red': 'أحجارك حمراء', 'you are ivory': 'أحجارك عاجية',
  'you are huhu': 'أنت من هوهو', 'you are yeknom': 'أنت من يكنوم',
  'banana on the jungle ledge': 'الموزة على حافة الغابة', 'banana in jungle furniture': 'الموزة في متجر أثاث الغابة',
  'banana on pathway 4': 'الموزة على الطريق ٤', 'banana by the bridge': 'الموزة عند الجسر',
  'banana on pathway 6': 'الموزة على الطريق ٦', 'jungle monkey': 'قرد الغابة',
  'pathway 2 monkey': 'قرد الطريق ٢', 'jungle centre monkey': 'قرد وسط الغابة',
  'pathway 3 monkey': 'قرد الطريق ٣', 'jungle room 2 monkey': 'قرد غرفة الغابة ٢',
  wrench: 'مفتاح الربط', bolt: 'البرغي', 'spare wheel': 'العجلة الاحتياطية', 'drill bit': 'ريشة المثقاب',
  nail: 'المسمار', 'second nail in the chest': 'المسمار الثاني في الصندوق', 'super huhu glue': 'غراء هوهو الممتاز',
  'pathway 1 chest': 'صندوق الطريق ١', 'help the shepherd on pathway 2': 'ساعد الراعي على الطريق ٢',
  'volcano temple 2 statue': 'تمثال معبد البركان ٢', 'left platform': 'المنصة اليسرى',
  'right platform': 'المنصة اليمنى', 'top platform': 'المنصة العليا', 'centre stone': 'الحجر الأوسط',
  crowbar: 'العتلة', 'repair the mine cart': 'أصلح عربة المنجم', 'summit stone': 'حجر القمة',
  'lever in the vase': 'الرافعة في المزهرية', 'repair the drawbridge': 'أصلح الجسر المتحرك',
  'find the wrench by the barrels': 'ابحث عن مفتاح الربط عند البراميل',
  'find the crowbar in volcano tunnel 1': 'ابحث عن العتلة في نفق البركان ١',
  'open the chest on volcano pathway 1': 'افتح الصندوق على طريق البركان ١',
  'help the shepherd on volcano pathway 2': 'ساعد الراعي على طريق البركان ٢',
  'pry loose the statue in volcano temple 2': 'استخدم العتلة على تمثال معبد البركان ٢',
  'search the vase in the jungle temple': 'فتّش المزهرية في معبد الغابة',
  'fit the lever in jungle corridor 3': 'ركّب الرافعة في ممر الغابة ٣',
  'visit the mechanic in volcano tunnel 1': 'زر الميكانيكي في نفق البركان ١',
  'monkeys · all five fed': 'القرود · أطعمت القرود الخمسة', 'mine cart · repaired': 'عربة المنجم · تم الإصلاح',
  'summit · restored': 'القمة · تم الترميم', 'drawbridge · repaired': 'الجسر المتحرك · تم الإصلاح',
  'could not save the journal. allow browser storage and try again.': 'تعذّر حفظ السجل. اسمح بالتخزين في المتصفح وحاول مجددًا.',
  'all five monkeys have eaten!': 'أطعمت القرود الخمسة!', 'sacred rock placed': 'وضعت الصخرة المقدسة',
  'all rocks placed. touch the centre stone.': 'وضعت كل الصخور. المس الحجر الأوسط.',
  'the mechanic fixed the mine cart!': 'أصلح الميكانيكي عربة المنجم!',
  'the sacred stones are back in place. the summit is restored!': 'عادت الصخور المقدسة إلى مكانها ورُممت القمة!',
  'the drawbridge is repaired. the explorer can cross!': 'أصلحت الجسر المتحرك. يستطيع المستكشف العبور الآن!',
  'place a sacred rock on each platform first': 'ضع صخرة مقدسة على كل منصة أولًا',
}

export function t(value: string): string {
  if (!arabic) return value
  if (Object.hasOwn(labels, value)) return labels[value]
  const seat = /^(you are (?:red|ivory|huhu|yeknom))\. (.+)$/.exec(value)
  if (seat) return t(seat[1]) + '. ' + t(seat[2])
  const quest = /^(monkeys|mine cart|sacred rocks) · (\d+\/\d+) (?:fed|parts|found) · (.+)$/.exec(value)
  if (quest) {
    const title = quest[1] === 'monkeys' ? 'إطعام القرود' : quest[1] === 'mine cart' ? 'قطع عربة المنجم' : 'الصخور المقدسة'
    return title + ' · ' + quest[2] + ' · ' + t(quest[3])
  }
  if (value.startsWith('drawbridge · ')) return 'الجسر المتحرك · ' + t(value.slice(13))
  if (value.startsWith('still needed · ')) return 'ينقصك · ' + value.slice(15).split(', ').map(t).join('، ')
  const room = /^(.+?) ?(\d+)( ✓)?$/.exec(value)
  if (room && Object.hasOwn(labels, room[1])) return labels[room[1]] + ' ' + room[2] + (room[3] ?? '')
  const person = /^(Online|Friend|Accept friend|Decline|Unblock|Signed in as|Trade with)( · | )(\w+)$/.exec(value)
  if (person) return labels[person[1]] + person[2] + person[3]
  const profile = /^(\w+) · (\d+) items · (\d+)\/9 gems$/.exec(value)
  if (profile) return (profile[1] === 'Guest' ? 'زائر' : profile[1]) + ' · الأغراض ' + profile[2] + ' · الجواهر ' + profile[3] + '/9'
  const trade = /^(\w+) offers (.+) for (\w+)’s (.+)$/.exec(value)
  if (trade) return 'يعرض ' + trade[1] + ' ' + t(trade[2]) + ' مقابل ' + t(trade[4]) + ' من ' + trade[3]
  const result = /^(You won! \+25 coins|Game over) · Score (\d+) · Best (\d+)(.*)$/.exec(value)
  if (result) return t(result[1]) + ' · النتيجة ' + result[2] + ' · الأفضل ' + result[3] + result[4]
  if (value.startsWith('repair the raft with ')) return 'أصلح الطوف باستخدام ' + value.slice(21).split(', ').map(t).join('، ')
  return value
    .replace(/^find the (.+)$/, (_, part) => 'ابحث عن ' + t(part))
    .replace(/^feed the (.+)$/, (_, monkey) => 'أطعم ' + t(monkey))
    .replace(/^found the (.+)$/, (_, part) => 'وجدت ' + t(part))
    .replace(/^(.+) in volcano junkyard (\d)$/, (_, part, n) => t(part) + ' في ساحة الخردة ' + n)
    .replace(/^touch the (.+) on volcano mountain 5$/, (_, part) => 'المس ' + t(part) + ' على جبل البركان ٥')
    .replace(/^bring a banana\. look for the (.+)\.$/, (_, fruit) => 'أحضر موزة. ابحث عن ' + t(fruit))
    .replace(/^banana delivered · (\d)\/5 monkeys fed$/, 'سلّمت الموزة · أطعمت $1/5 من القرود')
    .replace(/^(.+) · (\d)\/7 cart parts$/, (_, part, n) => t(part) + ' · قطع العربة ' + n + '/7')
    .replace(/^sacred rock found · take it to the (.+) on volcano mountain 5$/, (_, part) => 'وجدت صخرة مقدسة. خذها إلى ' + t(part) + ' على جبل البركان ٥')
    .replace(/^Buy · (\d+)$/, 'شراء · $1')
    .replace(/^(\d+) coins$/, '$1 عملة')
    .replace(/^\+15 coins · (\d+)\/9 gems$/, '+15 عملة · الجواهر $1/9')
    .replace(/^Click the floor to place (.+) · Cancel$/, (_, item) => 'انقر على الأرض لوضع ' + t(item) + ' · إلغاء')
    .replace(/^(.+) collected · (\d+) of 4 raft parts$/, (_, item, n) => 'جمعت ' + t(item) + ' · أجزاء الطوف ' + n + '/4')
    .replace(/^(.+) · collected$/, (_, item) => t(item) + ' · تم الجمع')
}

function translate(node: Node) {
  if (node instanceof Text) {
    const parent = node.parentElement
    if (!parent?.closest('dialog, main') || parent.closest('#bubble, input, textarea, script, style, [translate="no"]')) return
    if (parent.matches('p') && parent.closest('dialog')?.querySelector('[role=status]') && node.data.includes(' · ')) return
    const value = t(node.data)
    if (node.data !== value) node.data = value
    return
  }
  if (!(node instanceof HTMLElement)) return
  for (const attr of ['placeholder', 'title', 'aria-label']) {
    const value = node.getAttribute(attr)
    if (value && t(value) !== value) node.setAttribute(attr, t(value))
  }
  for (const child of node.childNodes) translate(child)
}

export function setupLanguage(): void {
  if (!arabic) return
  document.documentElement.lang = 'ar'
  document.documentElement.dir = 'rtl'
  document.title = t(document.title)
  // keep the chat input and submit button aligned with the fixed artwork
  document.querySelector('main form')?.setAttribute('dir', 'ltr')
  document.querySelector('main input')?.setAttribute('dir', 'auto')
  translate(document.body)
  new MutationObserver(records => {
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.addedNodes) translate(node)
      } else translate(record.target)
    }
  }).observe(document.body, {
    subtree: true, childList: true, characterData: true,
    attributeFilter: ['placeholder', 'title', 'aria-label'],
  })
}

const gameWords: Record<string, string> = {
  'jumps left': 'قفزات متبقية', 'pairs left': 'أزواج متبقية', 'flag mode': 'تحديد', 'dig mode': 'حفر',
  'time up': 'انتهى الوقت', 'loose parts': 'القطع', 'next level': 'المستوى التالي',
  'includes 150 bonus': 'تشمل ١٥٠ نقطة إضافية', 'in the right spot': 'في المكان الصحيح',
  'try again': 'حاول مرة أخرى', 'your turn': 'دورك', 'cherry bomb': 'قنبلة الكرز',
  'tap here to roll': 'اضغط لرمي النرد', 'tap here to pass': 'اضغط للتمرير',
  'tap here for the opening roll': 'اضغط لرمي نرد البداية', 'waiting for ivory to roll': 'في انتظار رمية الأبيض',
  'choose a checker': 'اختر قطعة', 'choose a gold point': 'اختر نقطة ذهبية',
  'enter from the bar': 'أدخل من الحاجز', 'tap to finish': 'اضغط للإنهاء',
  'waiting for': 'في انتظار', '1st': 'الأول', '2nd': 'الثاني', '3rd': 'الثالث',
  wave: 'موجة', ammo: 'ذخيرة', lives: 'محاولات', score: 'النتيجة', crossing: 'عبور',
  track: 'المسار', lap: 'الدورة', sheltered: 'ناجية', lost: 'مفقودة', arrows: 'أسهم',
  coconuts: 'جوز الهند', bombs: 'قنابل', stir: 'اخلط', gearbox: 'علبة التروس',
  level: 'المستوى', complete: 'اكتمل', points: 'نقطة', pts: 'نقطة', fish: 'أسماك',
  crystals: 'بلورات', stunned: 'صدمة', finish: 'إنهاء', s: 'ث', rings: 'حلقات', moves: 'حركات',
  cacti: 'صبار', safe: 'آمن', network: 'شبكة', hot: 'ساخن', hint: 'تلميح',
  wind: 'رياح', hp: 'صحة', huhu: 'هوهو', yeknom: 'يكنوم', rock: 'صخرة', coconut: 'جوز الهند',
  disc: 'قرص', ivory: 'الأبيض', red: 'الأحمر', wins: 'يفوز', off: 'خارج', blocked: 'محظور',
}
const gameLabels = new RegExp('(?<![a-z])(?:' + Object.keys(gameWords).join('|') + ')(?![a-z])', 'gi')
export function gameText(value: string): string {
  return arabic ? value.replace(gameLabels, word => gameWords[word.toLowerCase()]) : value
}
