// The Privacy Policy and Terms of Service, in English and Tamil.
// Kept apart from strings.js because they are long and only these two pages need them.
// {business}, {address}, {email} and {phone} are filled in from lib/contact.js.
// Every sentence here must match what the site really does. Change both languages together,
// and move "updated" to the day of the change.

export const LEGAL = {
  privacy: {
    en: {
      title: "Privacy Policy",
      updated: "Last updated: 27 December 2026",
      intro: [
        "This policy explains what personal information {business} (\"Qurix\", \"we\") collects through qurix.lk, why we collect it, who we share it with and what you can ask us to do with it.",
        "We follow Sri Lanka's Personal Data Protection Act, No. 9 of 2022. We never sell your information, and the website has no advertising or tracking.",
      ],
      sections: [
        {
          h: "1. Who we are",
          p: ["{business}, {address}. Email {email}, phone and WhatsApp {phone}. For anything in this policy, contact us at these details."],
        },
        {
          h: "2. What we collect",
          list: [
            "Your account: your name, your email address and your password. We never store the password itself, only a protected one-way version of it (a hash).",
            "Google sign-in: if you use \"Continue with Google\", Google tells us your name, your email address and an ID number for your Google account. We do not receive your Google password, contacts or any other Google data.",
            "Orders and quotes: your name, phone number, delivery choice and address, your notes, what you ordered, and the files, drawings or photos you upload (up to 5 files of 120 MB each).",
            "Bills and payments: the name, phone number and address on the bill, the amounts, and how and when you paid.",
            "Login codes: when we email you a 6-digit code, we keep your email address (and your name when you register) until the code is used or expires. These records are deleted after one day.",
            "Technical information: your IP address, the time and the page you asked for, and your browser type. We use it to keep the site safe, for example to stop someone guessing passwords or sending too many requests.",
          ],
        },
        {
          h: "3. Why we use it",
          list: [
            "To create and protect your account, and to send you login codes.",
            "To prepare quotes, make your orders, deliver them and send you updates on WhatsApp or by email.",
            "To keep bills and payment records, as the law requires of every business.",
            "To give returning customers their loyalty discount.",
            "To protect the website, our customers and ourselves from fraud and attacks.",
          ],
          p: ["We use your information only for these purposes, because we need it to serve you, because the law requires it, or because you asked us to."],
        },
        {
          h: "4. Cookies and storage in your browser",
          p: ["We use only what the site needs to work. There are no advertising or tracking cookies."],
          list: [
            "qurix_session: keeps you logged in. 30 days for customers, a few hours for our staff.",
            "qurix_challenge: remembers which emailed code your browser is waiting for. 10 minutes.",
            "qurix_browser: only if you tick \"Remember this browser\", so you are not asked for a code again on this device. 30 days.",
            "Storage on your device for your cart, your saved items and your chosen language. This never leaves your device until you place an order.",
            "When you open the login window, Google's sign-in button is loaded from Google, and Google may use its own cookies. Google's privacy policy applies to that part.",
          ],
        },
        {
          h: "5. Who we share it with",
          p: ["We share only what each one needs to do its job:"],
          list: [
            "Amazon Web Services (AWS): our website, database and backups run on AWS servers in Mumbai, India. This means your information is stored outside Sri Lanka, protected by AWS's security and our own.",
            "Google: for \"Continue with Google\", and Gmail, which we use to send login codes.",
            "Courier companies: your name, phone number and address, when you choose courier delivery.",
            "WhatsApp: when you message us or we send you an update there.",
            "Government and law: only when Sri Lankan law requires it.",
          ],
        },
        {
          h: "6. Payments",
          p: ["You can pay by card, by bank transfer or when you pick up your order, as our website explains. The website itself does not take card payments online at the moment. When we add online card payments, the card details will be handled by the payment company, never stored by us, and we will update this policy first."],
        },
        {
          h: "7. How long we keep it",
          list: [
            "Your account: until you ask us to delete it.",
            "Orders, quotes and uploaded files: we keep them so we can answer questions, repeat a job or fix a problem later. You can ask us to delete your files at any time.",
            "Bills and payments: kept for as long as tax and business law requires, even if you delete your account.",
            "Backups: we make a protected backup copy every night. After we delete something, a copy can remain in these backups for some time. Only we can open them.",
          ],
        },
        {
          h: "8. How we protect it",
          list: [
            "The whole site uses HTTPS, so what you send is encrypted on the way.",
            "Passwords and login codes are stored only as hashes, and codes expire in 10 minutes and allow only a few tries.",
            "Staff logins need a code sent by email every time, and staff see only what their job needs.",
            "We limit how fast anyone can try logins or send requests.",
          ],
          p: ["No system is perfectly safe. If something ever goes wrong with your information, we will tell you and the authorities as the law requires."],
        },
        {
          h: "9. Your rights",
          p: ["Under the Personal Data Protection Act you can ask us to:"],
          list: [
            "show you the information we hold about you;",
            "correct anything that is wrong;",
            "delete your information (except bills, which we must keep);",
            "stop using your information for something you no longer agree to.",
          ],
          p2: ["Email {email} or WhatsApp {phone}. We may ask you to prove who you are first, and we will answer within the time the law allows. If you are not happy with our answer, you can complain to the Data Protection Authority of Sri Lanka."],
        },
        {
          h: "10. Children",
          p: ["Our services are for adults. If you are under 18, please ask a parent or guardian to place the order for you."],
        },
        {
          h: "11. Changes to this policy",
          p: ["When we change this policy, we will update the date at the top. If a change is important, we will tell you on the website or by email."],
        },
      ],
    },
    ta: {
      title: "தனியுரிமைக் கொள்கை",
      updated: "கடைசியாகப் புதுப்பித்தது: 27 டிசம்பர் 2026",
      intro: [
        "qurix.lk மூலம் {business} (\"Qurix\", \"நாங்கள்\") என்ன தனிப்பட்ட தகவல்களைச் சேகரிக்கிறது, ஏன் சேகரிக்கிறது, யாருடன் பகிர்கிறது, அந்தத் தகவல்களைப் பற்றி நீங்கள் எங்களிடம் என்ன கேட்கலாம் என்பதை இந்தக் கொள்கை விளக்குகிறது.",
        "இலங்கையின் தனிப்பட்ட தரவுப் பாதுகாப்புச் சட்டம், இல. 9 / 2022 ஐ நாங்கள் பின்பற்றுகிறோம். உங்கள் தகவல்களை நாங்கள் ஒருபோதும் விற்பதில்லை. இந்த இணையத்தளத்தில் விளம்பரங்களோ கண்காணிப்போ இல்லை.",
      ],
      sections: [
        {
          h: "1. நாங்கள் யார்",
          p: ["{business}, {address}. ஈமெயில் {email}, தொலைபேசி மற்றும் WhatsApp {phone}. இந்தக் கொள்கை பற்றிய எந்தக் கேள்விக்கும் இவற்றில் எங்களைத் தொடர்புகொள்ளுங்கள்."],
        },
        {
          h: "2. நாங்கள் சேகரிப்பவை",
          list: [
            "உங்கள் கணக்கு: உங்கள் பெயர், ஈமெயில் முகவரி, கடவுச்சொல். கடவுச்சொல்லை நாங்கள் அப்படியே சேமிப்பதில்லை; அதன் பாதுகாக்கப்பட்ட ஒருவழி வடிவத்தை (hash) மட்டுமே வைத்திருக்கிறோம்.",
            "Google மூலம் உள்நுழைதல்: \"Continue with Google\" பயன்படுத்தினால், உங்கள் பெயர், ஈமெயில் முகவரி, உங்கள் Google கணக்கின் அடையாள இலக்கம் ஆகியவற்றை Google எங்களுக்குத் தரும். உங்கள் Google கடவுச்சொல், தொடர்புகள் அல்லது வேறு Google தரவுகள் எங்களுக்குக் கிடைக்காது.",
            "ஓடர்களும் கொட்டேஷன்களும்: உங்கள் பெயர், தொலைபேசி இலக்கம், டெலிவரி முறை மற்றும் முகவரி, உங்கள் குறிப்புகள், நீங்கள் ஓடர் செய்தவை, நீங்கள் அப்லோட் செய்யும் ஃபைல்கள், டிராயிங்குகள் அல்லது படங்கள் (ஒவ்வொன்றும் 120 MB வரை, 5 ஃபைல்கள் வரை).",
            "பில்களும் கொடுப்பனவுகளும்: பில்லில் உள்ள பெயர், தொலைபேசி இலக்கம், முகவரி, தொகைகள், நீங்கள் எப்படி, எப்போது பணம் செலுத்தினீர்கள் என்பது.",
            "உள்நுழைவுக் குறியீடுகள்: 6 இலக்கக் குறியீட்டை ஈமெயிலில் அனுப்பும்போது, குறியீடு பயன்படுத்தப்படும் வரை அல்லது காலாவதியாகும் வரை உங்கள் ஈமெயில் முகவரியை (பதிவு செய்யும்போது உங்கள் பெயரையும்) வைத்திருக்கிறோம். இந்தப் பதிவுகள் ஒரு நாளின் பின் அழிக்கப்படும்.",
            "தொழில்நுட்பத் தகவல்கள்: உங்கள் IP முகவரி, நேரம், நீங்கள் திறந்த பக்கம், உங்கள் பிரவுசர் வகை. கடவுச்சொல்லை ஊகிக்க முயல்வது அல்லது அளவுக்கு மீறிய கோரிக்கைகளை அனுப்புவது போன்றவற்றைத் தடுத்து, தளத்தைப் பாதுகாக்க இவற்றைப் பயன்படுத்துகிறோம்.",
          ],
        },
        {
          h: "3. ஏன் பயன்படுத்துகிறோம்",
          list: [
            "உங்கள் கணக்கை உருவாக்கவும் பாதுகாக்கவும், உள்நுழைவுக் குறியீடுகளை அனுப்பவும்.",
            "கொட்டேஷன் தயாரிக்க, உங்கள் ஓடர்களைச் செய்ய, டெலிவரி செய்ய, WhatsApp அல்லது ஈமெயிலில் அப்டேட்கள் அனுப்ப.",
            "எல்லா வணிகங்களுக்கும் சட்டம் கோருவதுபோல, பில்களையும் கொடுப்பனவுப் பதிவுகளையும் வைத்திருக்க.",
            "திரும்ப வரும் வாடிக்கையாளர்களுக்கு லோயல்டி டிஸ்கவுண்ட் வழங்க.",
            "மோசடிகளிலும் தாக்குதல்களிலும் இருந்து இணையத்தளத்தையும், எங்கள் வாடிக்கையாளர்களையும், எங்களையும் பாதுகாக்க.",
          ],
          p: ["உங்களுக்குச் சேவை செய்ய அவசியம் என்பதால், சட்டம் கோருவதால், அல்லது நீங்கள் கேட்டதால் மட்டுமே இந்த நோக்கங்களுக்கு உங்கள் தகவல்களைப் பயன்படுத்துகிறோம்."],
        },
        {
          h: "4. உங்கள் பிரவுசரில் உள்ள குக்கீகளும் சேமிப்பும்",
          p: ["தளம் இயங்கத் தேவையானவற்றை மட்டுமே பயன்படுத்துகிறோம். விளம்பர அல்லது கண்காணிப்புக் குக்கீகள் இல்லை."],
          list: [
            "qurix_session: உங்களை உள்நுழைந்த நிலையில் வைத்திருக்கும். வாடிக்கையாளர்களுக்கு 30 நாட்கள், எங்கள் ஊழியர்களுக்குச் சில மணித்தியாலங்கள்.",
            "qurix_challenge: உங்கள் பிரவுசர் எந்த ஈமெயில் குறியீட்டுக்காகக் காத்திருக்கிறது என்பதை நினைவில் வைக்கும். 10 நிமிடங்கள்.",
            "qurix_browser: \"இந்த பிரவுசரை நினைவில் வை\" என்பதைத் தெரிவு செய்தால் மட்டும். இந்தச் சாதனத்தில் மீண்டும் குறியீடு கேட்கப்படாது. 30 நாட்கள்.",
            "உங்கள் கார்ட், சேமித்த பொருட்கள், நீங்கள் தெரிவு செய்த மொழி ஆகியவை உங்கள் சாதனத்திலேயே சேமிக்கப்படும். நீங்கள் ஓடர் செய்யும் வரை இவை உங்கள் சாதனத்தை விட்டு வெளியே போகாது.",
            "உள்நுழைவுச் சாளரத்தைத் திறக்கும்போது Google இன் உள்நுழைவுப் பொத்தான் Google இலிருந்து ஏற்றப்படும்; Google தனது சொந்தக் குக்கீகளைப் பயன்படுத்தலாம். அந்தப் பகுதிக்கு Google இன் தனியுரிமைக் கொள்கை பொருந்தும்.",
          ],
        },
        {
          h: "5. யாருடன் பகிர்கிறோம்",
          p: ["ஒவ்வொருவருக்கும் அவர்களின் வேலைக்குத் தேவையானதை மட்டுமே பகிர்கிறோம்:"],
          list: [
            "Amazon Web Services (AWS): எங்கள் இணையத்தளம், தரவுத்தளம், பேக்கப்புகள் இந்தியாவின் மும்பையில் உள்ள AWS சர்வர்களில் இயங்குகின்றன. அதாவது உங்கள் தகவல்கள் இலங்கைக்கு வெளியே சேமிக்கப்படுகின்றன; AWS இன் பாதுகாப்பும் எங்கள் பாதுகாப்பும் அவற்றைப் பாதுகாக்கின்றன.",
            "Google: \"Continue with Google\" க்காகவும், உள்நுழைவுக் குறியீடுகளை அனுப்ப நாங்கள் பயன்படுத்தும் Gmail க்காகவும்.",
            "கூரியர் நிறுவனங்கள்: கூரியர் டெலிவரியைத் தெரிவு செய்தால், உங்கள் பெயர், தொலைபேசி இலக்கம், முகவரி.",
            "WhatsApp: நீங்கள் எங்களுக்கு மெசேஜ் அனுப்பும்போது அல்லது நாங்கள் அங்கு அப்டேட் அனுப்பும்போது.",
            "அரசாங்கமும் சட்டமும்: இலங்கைச் சட்டம் கோரும்போது மட்டும்.",
          ],
        },
        {
          h: "6. கொடுப்பனவுகள்",
          p: ["எங்கள் இணையத்தளத்தில் சொல்லியுள்ளபடி கார்ட், பேங்க் டிரான்ஸ்ஃபர், அல்லது ஓடரை எடுக்கும்போது பணம் செலுத்தலாம். தற்போது இணையத்தளம் ஒன்லைனில் கார்ட் கொடுப்பனவுகளை ஏற்பதில்லை. ஒன்லைன் கார்ட் கொடுப்பனவுகளைச் சேர்க்கும்போது, கார்ட் விபரங்களைக் கொடுப்பனவு நிறுவனமே கையாளும், நாங்கள் ஒருபோதும் சேமிக்க மாட்டோம்; அதற்கு முன் இந்தக் கொள்கையைப் புதுப்பிப்போம்."],
        },
        {
          h: "7. எவ்வளவு காலம் வைத்திருக்கிறோம்",
          list: [
            "உங்கள் கணக்கு: அதை அழிக்கும்படி நீங்கள் கேட்கும் வரை.",
            "ஓடர்கள், கொட்டேஷன்கள், அப்லோட் செய்த ஃபைல்கள்: கேள்விகளுக்குப் பதில் சொல்ல, ஒரு வேலையை மீண்டும் செய்ய, அல்லது பின்னர் ஒரு பிரச்சினையைச் சரிசெய்ய இவற்றை வைத்திருக்கிறோம். உங்கள் ஃபைல்களை அழிக்கும்படி எப்போது வேண்டுமானாலும் கேட்கலாம்.",
            "பில்களும் கொடுப்பனவுகளும்: உங்கள் கணக்கை அழித்தாலும், வரி மற்றும் வணிகச் சட்டம் கோரும் காலம் வரை வைத்திருக்கப்படும்.",
            "பேக்கப்புகள்: ஒவ்வொரு இரவும் பாதுகாக்கப்பட்ட பேக்கப் பிரதி ஒன்றை எடுக்கிறோம். ஒன்றை அழித்த பின்னரும், அதன் பிரதி இந்தப் பேக்கப்புகளில் சில காலம் இருக்கலாம். அவற்றை எங்களால் மட்டுமே திறக்க முடியும்.",
          ],
        },
        {
          h: "8. எப்படிப் பாதுகாக்கிறோம்",
          list: [
            "முழுத் தளமும் HTTPS பயன்படுத்துகிறது; நீங்கள் அனுப்புவது வழியில் குறியாக்கம் (encrypt) செய்யப்படுகிறது.",
            "கடவுச்சொற்களும் உள்நுழைவுக் குறியீடுகளும் hash வடிவில் மட்டுமே சேமிக்கப்படுகின்றன. குறியீடுகள் 10 நிமிடங்களில் காலாவதியாகும்; சில முயற்சிகள் மட்டுமே அனுமதிக்கப்படும்.",
            "ஊழியர்கள் ஒவ்வொரு தடவையும் ஈமெயில் குறியீட்டுடன் உள்நுழைய வேண்டும்; அவர்களின் வேலைக்குத் தேவையானதை மட்டுமே அவர்கள் பார்க்க முடியும்.",
            "உள்நுழைவு முயற்சிகளையும் கோரிக்கைகளையும் யாரும் எவ்வளவு வேகமாக அனுப்பலாம் என்பதை வரையறுக்கிறோம்.",
          ],
          p: ["எந்த அமைப்பும் முழுமையாகப் பாதுகாப்பானது அல்ல. உங்கள் தகவல்களுக்கு ஏதாவது பிரச்சினை ஏற்பட்டால், சட்டம் கோருவதுபோல உங்களுக்கும் அதிகாரிகளுக்கும் அறிவிப்போம்."],
        },
        {
          h: "9. உங்கள் உரிமைகள்",
          p: ["தனிப்பட்ட தரவுப் பாதுகாப்புச் சட்டத்தின்படி நீங்கள் எங்களிடம் கேட்கலாம்:"],
          list: [
            "உங்களைப் பற்றி நாங்கள் வைத்திருக்கும் தகவல்களைக் காட்டும்படி;",
            "பிழையானவற்றைத் திருத்தும்படி;",
            "உங்கள் தகவல்களை அழிக்கும்படி (நாங்கள் வைத்திருக்க வேண்டிய பில்களைத் தவிர);",
            "நீங்கள் இனி ஒப்புக்கொள்ளாத ஒரு விடயத்துக்கு உங்கள் தகவல்களைப் பயன்படுத்துவதை நிறுத்தும்படி.",
          ],
          p2: ["{email} க்கு ஈமெயில் அனுப்புங்கள், அல்லது {phone} இல் WhatsApp செய்யுங்கள். முதலில் நீங்கள் யார் என்பதை உறுதிப்படுத்தக் கேட்கலாம்; சட்டம் அனுமதிக்கும் காலத்துக்குள் பதில் தருவோம். எங்கள் பதிலில் திருப்தி இல்லையென்றால், இலங்கை தரவுப் பாதுகாப்பு அதிகாரசபையிடம் முறையிடலாம்."],
        },
        {
          h: "10. சிறுவர்கள்",
          p: ["எங்கள் சேவைகள் வயதுவந்தவர்களுக்கானவை. உங்களுக்கு 18 வயதுக்குக் குறைவென்றால், பெற்றோர் அல்லது பாதுகாவலர் ஒருவரை உங்களுக்காக ஓடர் செய்யச் சொல்லுங்கள்."],
        },
        {
          h: "11. இந்தக் கொள்கையில் மாற்றங்கள்",
          p: ["இந்தக் கொள்கையை மாற்றும்போது, மேலே உள்ள திகதியைப் புதுப்பிப்போம். முக்கியமான மாற்றமென்றால், இணையத்தளத்தில் அல்லது ஈமெயில் மூலம் அறிவிப்போம்."],
        },
      ],
    },
  },

  terms: {
    en: {
      title: "Terms of Service",
      updated: "Last updated: 27 December 2026",
      intro: [
        "These terms apply when you use qurix.lk, create an account, order a product or ask {business} for a quote. By using the site you agree to them. Please also read our Privacy Policy.",
      ],
      sections: [
        {
          h: "1. Who we are",
          p: ["{business}, {address}. Email {email}, phone and WhatsApp {phone}."],
        },
        {
          h: "2. Your account",
          list: [
            "Give your real name and an email address you can read: we send login codes there.",
            "Keep your password and your login codes to yourself. Never share a code with anyone, including someone who says they are from Qurix: we will never ask you for one.",
            "Tell us straight away if you think someone else has used your account.",
            "We may block an account that is used for fraud, abuse or attacks on the site.",
          ],
        },
        {
          h: "3. Quotes and custom jobs",
          list: [
            "When you send a quote request, our team checks it and replies with a price, usually within 24 hours.",
            "The automatic check of your 3D model (size and volume) is a guide only. The price and whether the job can be made are confirmed by our team.",
            "Nothing is made until you accept the price.",
            "Custom work is made to your file, drawing or description. Please check sizes, materials and quantities before you accept, because we make what was agreed.",
          ],
        },
        {
          h: "4. Shop products",
          list: [
            "Prices on the website are in Sri Lankan rupees (LKR) and are confirmed when you place the order.",
            "Photos show the product as closely as we can. Small differences in colour or finish are normal for workshop-made items.",
            "If we cannot supply something you ordered, we will tell you and you will not pay for it.",
          ],
        },
        {
          h: "5. Payment",
          p: ["You can pay by card, by bank transfer or when you pick up your order. The website itself does not take card payments online at the moment. A job may need part or full payment before we start; we will tell you before you accept."],
        },
        {
          h: "6. Delivery and pickup",
          p: ["You can pick up your order in Jaffna, or we send it by courier anywhere in Sri Lanka. Courier delivery times are estimates given by the courier company. Please check your order when you receive it and tell us about any damage as soon as possible."],
        },
        {
          h: "7. Loyalty discounts",
          p: ["Returning customers get a discount on prints and products, not on delivery, as shown on our website. We may change the discount levels for future orders; an order already accepted keeps its price."],
        },
        {
          h: "8. Cancellations, problems and refunds",
          p: ["If you want to cancel, or if something is wrong with your order, contact us as soon as possible on WhatsApp or by email. Custom-made work cannot always be cancelled once we have started, but we will look at every case fairly and in line with Sri Lankan consumer law. Nothing in these terms takes away your rights under that law."],
        },
        {
          h: "9. Your files and designs",
          list: [
            "You keep all rights to the files, drawings and designs you send us. We use them only to quote and make your job.",
            "You must have the right to have the item made. Do not send designs that copy someone else's protected work without permission.",
            "We do not make weapons, illegal items, or anything we believe is unsafe or meant to harm people. We may refuse any job.",
          ],
        },
        {
          h: "10. Using the website",
          p: ["Do not try to break into the site, overload it, read other people's information or misuse it in any other way. We may block anyone who does."],
        },
        {
          h: "11. Our responsibility",
          p: ["We check every job before it leaves the workshop and do our best to keep the website correct and available. We are responsible for the work we agreed to do, as Sri Lankan law provides, but not for losses we could not reasonably foresee, or for how an item is used after delivery in a way it was not made for."],
        },
        {
          h: "12. Changes and law",
          p: ["We may update these terms and will change the date at the top when we do. Orders already accepted follow the terms that applied at the time. These terms are governed by the laws of Sri Lanka."],
        },
      ],
    },
    ta: {
      title: "சேவை விதிமுறைகள்",
      updated: "கடைசியாகப் புதுப்பித்தது: 27 டிசம்பர் 2026",
      intro: [
        "qurix.lk ஐப் பயன்படுத்தும்போது, கணக்கு உருவாக்கும்போது, பொருள் ஒன்றை ஓடர் செய்யும்போது, அல்லது {business} இடம் கொட்டேஷன் கேட்கும்போது இந்த விதிமுறைகள் பொருந்தும். தளத்தைப் பயன்படுத்துவதன் மூலம் இவற்றை ஏற்றுக்கொள்கிறீர்கள். எங்கள் தனியுரிமைக் கொள்கையையும் வாசியுங்கள்.",
      ],
      sections: [
        {
          h: "1. நாங்கள் யார்",
          p: ["{business}, {address}. ஈமெயில் {email}, தொலைபேசி மற்றும் WhatsApp {phone}."],
        },
        {
          h: "2. உங்கள் கணக்கு",
          list: [
            "உங்கள் உண்மையான பெயரையும் நீங்கள் வாசிக்கக்கூடிய ஈமெயில் முகவரியையும் கொடுங்கள்: உள்நுழைவுக் குறியீடுகளை அங்குதான் அனுப்புவோம்.",
            "உங்கள் கடவுச்சொல்லையும் உள்நுழைவுக் குறியீடுகளையும் யாருடனும் பகிராதீர்கள். Qurix இலிருந்து பேசுவதாகச் சொல்பவருக்கும் குறியீட்டைக் கொடுக்காதீர்கள்: நாங்கள் ஒருபோதும் கேட்க மாட்டோம்.",
            "வேறு யாராவது உங்கள் கணக்கைப் பயன்படுத்தியதாகச் சந்தேகித்தால் உடனே எங்களுக்குச் சொல்லுங்கள்.",
            "மோசடி, துஷ்பிரயோகம், அல்லது தளத்தின் மீதான தாக்குதல்களுக்குப் பயன்படுத்தப்படும் கணக்கை நாங்கள் தடை செய்யலாம்.",
          ],
        },
        {
          h: "3. கொட்டேஷன்களும் தனிப்பயன் வேலைகளும்",
          list: [
            "நீங்கள் கொட்டேஷன் கோரிக்கை அனுப்பும்போது, எங்கள் டீம் அதைப் பார்த்து, வழக்கமாக 24 மணித்தியாலத்துக்குள் விலையுடன் பதில் தரும்.",
            "உங்கள் 3D மொடலின் தானியங்கிச் சோதனை (அளவு, கனவளவு) ஒரு வழிகாட்டி மட்டுமே. விலையையும் வேலையைச் செய்ய முடியுமா என்பதையும் எங்கள் டீம் உறுதிப்படுத்தும்.",
            "நீங்கள் விலையை ஏற்கும் வரை எதுவும் செய்யப்படாது.",
            "தனிப்பயன் வேலை உங்கள் ஃபைல், டிராயிங் அல்லது விபரத்தின்படி செய்யப்படும். ஒப்புக்கொண்டதையே செய்வோம் என்பதால், ஏற்க முன் அளவுகள், மெட்டீரியல்கள், எண்ணிக்கைகளைச் சரிபாருங்கள்.",
          ],
        },
        {
          h: "4. கடைப் பொருட்கள்",
          list: [
            "இணையத்தளத்தில் உள்ள விலைகள் இலங்கை ரூபாயில் (LKR) உள்ளன; நீங்கள் ஓடர் செய்யும்போது உறுதிப்படுத்தப்படும்.",
            "படங்கள் பொருளை இயன்றவரை சரியாகக் காட்டுகின்றன. வேர்க்ஷொப்பில் செய்யப்படும் பொருட்களில் நிறத்திலோ ஃபினிஷிலோ சிறிய வேறுபாடுகள் இயல்பானவை.",
            "நீங்கள் ஓடர் செய்த ஒன்றை எங்களால் வழங்க முடியாவிட்டால், உங்களுக்குச் சொல்வோம்; அதற்கு நீங்கள் பணம் செலுத்த வேண்டியதில்லை.",
          ],
        },
        {
          h: "5. கொடுப்பனவு",
          p: ["கார்ட், பேங்க் டிரான்ஸ்ஃபர், அல்லது ஓடரை எடுக்கும்போது பணம் செலுத்தலாம். தற்போது இணையத்தளம் ஒன்லைனில் கார்ட் கொடுப்பனவுகளை ஏற்பதில்லை. சில வேலைகளைத் தொடங்க முன் பகுதி அல்லது முழுக் கொடுப்பனவு தேவைப்படலாம்; நீங்கள் ஏற்க முன் சொல்வோம்."],
        },
        {
          h: "6. டெலிவரியும் நேரில் எடுத்தலும்",
          p: ["உங்கள் ஓடரை யாழ்ப்பாணத்தில் நேரில் வந்து எடுக்கலாம், அல்லது இலங்கை முழுவதும் கூரியர் மூலம் அனுப்புவோம். கூரியர் டெலிவரி நேரங்கள் கூரியர் நிறுவனம் தரும் மதிப்பீடுகள். ஓடர் கிடைத்ததும் சரிபார்த்து, ஏதாவது சேதமிருந்தால் இயன்றவரை விரைவில் எங்களுக்குச் சொல்லுங்கள்."],
        },
        {
          h: "7. லோயல்டி டிஸ்கவுண்டுகள்",
          p: ["எங்கள் இணையத்தளத்தில் காட்டியுள்ளபடி, திரும்ப வரும் வாடிக்கையாளர்களுக்குப் பிரின்ட்களுக்கும் பொருட்களுக்கும் டிஸ்கவுண்ட் உண்டு, டெலிவரிக்கு இல்லை. எதிர்கால ஓடர்களுக்கான டிஸ்கவுண்ட் அளவுகளை மாற்றலாம்; ஏற்கனவே ஏற்கப்பட்ட ஓடரின் விலை மாறாது."],
        },
        {
          h: "8. ரத்துசெய்தல், பிரச்சினைகள், பணத்தைத் திருப்பித் தருதல்",
          p: ["ஓடரை ரத்துசெய்ய விரும்பினால், அல்லது உங்கள் ஓடரில் ஏதாவது பிழையிருந்தால், இயன்றவரை விரைவில் WhatsApp அல்லது ஈமெயில் மூலம் எங்களைத் தொடர்புகொள்ளுங்கள். தனிப்பயன் வேலையை நாங்கள் தொடங்கிய பின் எப்போதும் ரத்துசெய்ய முடியாது; ஆனால் ஒவ்வொரு விடயத்தையும் நியாயமாகவும் இலங்கை நுகர்வோர் சட்டத்துக்கு அமையவும் பார்ப்போம். அந்தச் சட்டத்தின் கீழ் உங்களுக்குள்ள உரிமைகளை இந்த விதிமுறைகள் எதுவும் பறிக்காது."],
        },
        {
          h: "9. உங்கள் ஃபைல்களும் டிசைன்களும்",
          list: [
            "நீங்கள் அனுப்பும் ஃபைல்கள், டிராயிங்குகள், டிசைன்கள் மீதான எல்லா உரிமைகளும் உங்களுடையவையே. கொட்டேஷன் தரவும் உங்கள் வேலையைச் செய்யவும் மட்டுமே அவற்றைப் பயன்படுத்துவோம்.",
            "அந்தப் பொருளைச் செய்விக்க உங்களுக்கு உரிமை இருக்க வேண்டும். வேறொருவரின் பாதுகாக்கப்பட்ட படைப்பை அனுமதியின்றிப் பிரதி செய்யும் டிசைன்களை அனுப்பாதீர்கள்.",
            "ஆயுதங்கள், சட்டவிரோதப் பொருட்கள், அல்லது பாதுகாப்பற்றது அல்லது மக்களுக்குத் தீங்கு செய்யும் நோக்குடையது என நாங்கள் கருதும் எதையும் செய்ய மாட்டோம். எந்த வேலையையும் மறுக்கலாம்.",
          ],
        },
        {
          h: "10. இணையத்தளத்தைப் பயன்படுத்துதல்",
          p: ["தளத்துக்குள் அத்துமீறி நுழைய, அதை அதிக சுமைக்கு உள்ளாக்க, மற்றவர்களின் தகவல்களை வாசிக்க, அல்லது வேறு எந்த வகையிலும் தவறாகப் பயன்படுத்த முயலாதீர்கள். அப்படிச் செய்பவர்களைத் தடை செய்யலாம்."],
        },
        {
          h: "11. எங்கள் பொறுப்பு",
          p: ["ஒவ்வொரு வேலையையும் வேர்க்ஷொப்பை விட்டுப் போக முன் சரிபார்க்கிறோம்; இணையத்தளத்தைச் சரியாகவும் கிடைக்கக்கூடியதாகவும் வைத்திருக்க முயல்கிறோம். இலங்கைச் சட்டம் வழங்குவதுபோல, நாங்கள் ஒப்புக்கொண்ட வேலைக்கு நாங்கள் பொறுப்பு; ஆனால் நியாயமாக முன்கூட்டியே அறிய முடியாத இழப்புகளுக்கோ, டெலிவரியின் பின் ஒரு பொருள் அது செய்யப்படாத விதத்தில் பயன்படுத்தப்படுவதற்கோ பொறுப்பல்ல."],
        },
        {
          h: "12. மாற்றங்களும் சட்டமும்",
          p: ["இந்த விதிமுறைகளைப் புதுப்பிக்கலாம்; அப்போது மேலே உள்ள திகதியை மாற்றுவோம். ஏற்கனவே ஏற்கப்பட்ட ஓடர்களுக்கு அப்போது இருந்த விதிமுறைகளே பொருந்தும். இந்த விதிமுறைகள் இலங்கைச் சட்டங்களுக்கு உட்பட்டவை."],
        },
      ],
    },
  },
};
