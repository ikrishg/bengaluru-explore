/* Where a visit can start. Metres east and south of the middle of the city: the player is put into the nearest street */
const spawn = (id, x, z, en, kn, hi) => ({ id, name: { en, kn, hi }, x, z });

export const SPAWNS = [
  spawn('cubbon-park', -250, 150, 'Cubbon Park', 'ಕಬ್ಬನ್ ಪಾರ್ಕ್', 'कब्बन पार्क'),
  spawn('majestic', -2223, -200, 'Majestic', 'ಮೆಜೆಸ್ಟಿಕ್', 'मैजेस्टिक'),
  spawn('mg-road', 1507, 19, 'MG Road', 'ಎಂ.ಜಿ. ರಸ್ತೆ', 'एमजी रोड'),
  spawn('indiranagar', 4964, -291, 'Indiranagar', 'ಇಂದಿರಾನಗರ', 'इंदिरानगर'),
  spawn('koramangala', 3428, 4481, 'Koramangala', 'ಕೋರಮಂಗಲ', 'कोरमंगला'),
  spawn('jayanagar', -1020, 5436, 'Jayanagar', 'ಜಯನಗರ', 'जयनगर'),
  spawn('whitefield', 17905, -2218, 'Whitefield', 'ವೈಟ್‌ಫೀಲ್ಡ್', 'व्हाइटफ़ील्ड'),
  spawn('lalbagh', -900, 2877, 'Lalbagh', 'ಲಾಲ್‌ಬಾಗ್', 'लालबाग'),
  spawn('bangalore-palace', -70, -2508, 'Bangalore Palace', 'ಬೆಂಗಳೂರು ಅರಮನೆ', 'बैंगलोर पैलेस'),
  spawn('iskcon', -4533, -3769, 'ISKCON', 'ಇಸ್ಕಾನ್', 'इस्कॉन'),
  spawn('airport', 12590, -24752, 'Airport', 'ವಿಮಾನ ನಿಲ್ದಾಣ', 'हवाई अड्डा'),
];
