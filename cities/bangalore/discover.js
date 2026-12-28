/* The neighbourhoods to discover: well-known ones only. Metres east and south of the middle of the city, from the places in net.json */
const area = (x, z, en, kn, hi) => ({ name: { en, kn, hi }, x, z });

export const NEIGHBOURHOODS = [
  area(1507, 19, 'MG Road', 'ಎಂ.ಜಿ. ರಸ್ತೆ', 'एमजी रोड'),
  area(4980, 50, 'Indiranagar', 'ಇಂದಿರಾನಗರ', 'इंदिरानगर'),
  area(3428, 4481, 'Koramangala', 'ಕೋರಮಂಗಲ', 'कोरमंगला'),
  area(-1020, 5436, 'Jayanagar', 'ಜಯನಗರ', 'जयनगर'),
  area(17905, -2218, 'Whitefield', 'ವೈಟ್‌ಫೀಲ್ಡ್', 'व्हाइटफ़ील्ड'),
  area(-2223, -200, 'Majestic', 'ಮೆಜೆಸ್ಟಿಕ್', 'मैजेस्टिक'),
  area(1280, 77, 'Church Street', 'ಚರ್ಚ್ ಸ್ಟ್ರೀಟ್', 'चर्च स्ट्रीट'),
  area(1671, -719, 'Commercial Street', 'ಕಮರ್ಷಿಯಲ್ ಸ್ಟ್ರೀಟ್', 'कमर्शियल स्ट्रीट'),
  area(-2329, -2494, 'Malleshwaram', 'ಮಲ್ಲೇಶ್ವರಂ', 'मल्लेश्वरम'),
  area(-1889, 3760, 'Basavanagudi', 'ಬಸವನಗುಡಿ', 'बसवनगुड़ी'),
  area(-2094, 6691, 'Banashankari', 'ಬನಶಂಕರಿ', 'बनशंकरी'),
  area(7661, 13188, 'Electronic City', 'ಎಲೆಕ್ಟ್ರಾನಿಕ್ ಸಿಟಿ', 'इलेक्ट्रॉनिक सिटी'),
  area(-4158, -4969, 'Yeshwanthpur', 'ಯಶವಂತಪುರ', 'यशवंतपुर'),
  area(445, -6649, 'Hebbal', 'ಹೆಬ್ಬಾಳ', 'हेब्बाल'),
  area(11177, -3519, 'KR Puram', 'ಕೆ.ಆರ್. ಪುರಂ', 'के.आर. पुरम'),
  area(1361, -1088, 'Shivajinagar', 'ಶಿವಾಜಿನಗರ', 'शिवाजीनगर'),
  area(4990, 7092, 'HSR Layout', 'ಎಚ್.ಎಸ್.ಆರ್. ಲೇಔಟ್', 'एचएसआर लेआउट'),
  area(1995, 6273, 'BTM Layout', 'ಬಿ.ಟಿ.ಎಂ. ಲೇಔಟ್', 'बीटीएम लेआउट'),
  area(11738, 2080, 'Marathahalli', 'ಮಾರತ್ತಹಳ್ಳಿ', 'मारतहल्ली'),
  area(4914, 1464, 'Domlur', 'ದೊಮ್ಮಲೂರು', 'दोम्लूर'),
  area(-1867, 654, 'Chickpet', 'ಚಿಕ್ಕಪೇಟೆ', 'चिकपेट'),
  area(9275, 5012, 'Bellandur', 'ಬೆಳ್ಳಂದೂರು', 'बेलंदूर'),
  area(374, -13829, 'Yelahanka', 'ಯಲಹಂಕ', 'येलहंका'),
  area(-4529, -3035, 'Rajajinagar', 'ರಾಜಾಜಿನಗರ', 'राजाजीनगर'),
];
