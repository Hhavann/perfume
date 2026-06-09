CREATE DATABASE IF NOT EXISTS essencia CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE essencia;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL UNIQUE,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  is_admin TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

DROP TABLE IF EXISTS products;

CREATE TABLE products (
  id INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(160) NOT NULL,
  arabicName VARCHAR(160) NULL,
  subtitle VARCHAR(160) NULL,
  chamber VARCHAR(50) NOT NULL,
  brand VARCHAR(120) NOT NULL DEFAULT 'ALFARAS',
  brandId VARCHAR(120) NOT NULL DEFAULT 'alfaras',
  artifactCode VARCHAR(50) NOT NULL,
  heritageYear VARCHAR(30) NOT NULL,
  originRegion VARCHAR(120) NOT NULL,
  price INT NOT NULL,
  sizes JSON NOT NULL,
  concentration VARCHAR(50) NOT NULL,
  rating DECIMAL(3,1) NOT NULL DEFAULT 5.0,
  reviews INT NOT NULL DEFAULT 0,
  isNew TINYINT(1) NOT NULL DEFAULT 0,
  isLimited TINYINT(1) NOT NULL DEFAULT 0,
  fragranceType VARCHAR(50) NOT NULL,
  topNotes JSON NOT NULL,
  heartNotes JSON NOT NULL,
  baseNotes JSON NOT NULL,
  description TEXT NOT NULL,
  perfumersChronicle TEXT NULL,
  arabicStory TEXT NULL,
  image TEXT NOT NULL,
  sealColor VARCHAR(30) NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(30) NOT NULL UNIQUE,
  user_id INT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  address TEXT NOT NULL,
  city VARCHAR(80) NOT NULL,
  state VARCHAR(80) NOT NULL,
  pincode VARCHAR(12) NOT NULL,
  payment_method VARCHAR(30) NOT NULL,
  subtotal INT NOT NULL,
  shipping INT NOT NULL,
  cod_fee INT NOT NULL,
  total INT NOT NULL,
  item_count INT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Processing',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  product_name VARCHAR(160) NOT NULL,
  size_ml INT NOT NULL,
  price INT NOT NULL,
  quantity INT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  subject VARCHAR(120) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'New',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Default Admin
INSERT INTO users (name, email, phone, password_hash, is_admin)
VALUES ('Admin User', 'admin@essencia.in', '', '$2y$10$GfCR5oV1Rn01JYHrYg4dauAKWXfu63uWB4CDE6fR0bq4O.c2wJxr.', 1)
ON DUPLICATE KEY UPDATE is_admin = VALUES(is_admin);

INSERT INTO products (id, name, arabicName, subtitle, chamber, brand, brandId, artifactCode, heritageYear, originRegion, price, sizes, concentration, rating, reviews, isNew, isLimited, fragranceType, topNotes, heartNotes, baseNotes, description, perfumersChronicle, arabicStory, image, sealColor) VALUES
(1, 'Oud Al Muluk', 'عود الملوك', 'Oud of Kings', 'oud', 'ALFARAS', 'alfaras', 'ALF-OUD-001', '743 AH', 'Borneo & Cambodia', 28000, '[{"ml":15,"price":12000},{"ml":30,"price":28000},{"ml":50,"price":45000}]', 'Pure Attar', 5.0, 312, 0, 0, 'oud', '["Cambodian Oud","Saffron","Smoke"]', '["Royal Musk","Sandalwood","Amber Resin"]', '["Dark Oud","Vetiver","Sacred Incense"]', 'Recovered from the personal vault of a 14th-century Arabian sultan, Oud Al Muluk is the darkest, most sovereign wood we have ever distilled. Worn only by kings.', 'In the year 743 AH, a Yemeni perfumer named Ibn Rashid discovered a grove of infected Aquilaria trees in the mountains of Dhofar. From their resin, he distilled what courts would call the scent of divine authority. This formula has never been altered.', 'في عام ٧٤٣ للهجرة، اكتشف عطار يمني يدعى ابن راشد بستاناً من أشجار العقيلاريا المصابة في جبال ظفار.', 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?w=600&h=800&fit=crop', '#C49B3A'),
(2, 'Oud Al Layl', 'عود الليل', 'Oud of the Night', 'oud', 'ALFARAS', 'alfaras', 'ALF-OUD-002', '891 AH', 'India', 18500, '[{"ml":15,"price":8000},{"ml":30,"price":18500},{"ml":50,"price":32000}]', 'Pure Attar', 4.9, 187, 0, 0, 'oud', '["Indian Oud","Cardamom","Clove"]', '["Dark Rose","Amber","Jasmine"]', '["Sandalwood","Musk","Incense"]', 'A nocturnal composition. Oud Al Layl was formulated for moonlit ceremonies in the Mughal court, where incense burned through the hours of darkness.', 'This formula was carried from Delhi to Mecca in sealed copper vessels during the pilgrimage of 891 AH. The perfumer who created it never revealed his name.', 'حُمل هذا العطر من دلهي إلى مكة المكرمة في أوعية نحاسية مختومة خلال موسم الحج عام ٨٩١ هجرية.', 'https://images.unsplash.com/photo-1547887538-e3a2f32cb1cc?w=600&h=800&fit=crop', '#C49B3A'),
(3, 'Oud Al Sultani', 'عود السلطاني', 'The Sultan\'s Oud', 'oud', 'ALFARAS', 'alfaras', 'ALF-OUD-003', '1102 AH', 'Brunei', 52000, '[{"ml":12,"price":25000},{"ml":30,"price":52000}]', 'Royal Attar', 5.0, 48, 1, 1, 'oud', '["Brunei Oud","Rose Absolute","Saffron"]', '["Ambergris","Civet","Frankincense"]', '["Oud Resin","Dark Amber","Royal Musk"]', 'The rarest formula in the ALFARAS treasury. Oud Al Sultani was presented to the Ottoman Sultan Suleiman as a diplomatic gift in 1102 AH. Only 12 bottles exist.', 'Gifted by the Omani ambassador to Constantinople, this singular composition caused the Sultan to declare: "This is not perfume — this is sovereignty made visible."', 'قدّمه السفير العماني هدية دبلوماسية للسلطان سليمان في القسطنطينية، فأعلن السلطان: "هذا ليس عطراً - بل هو السيادة مرئيةً."', 'https://images.unsplash.com/photo-1594938298603-c8148c4b4769?w=600&h=800&fit=crop', '#C49B3A'),
(4, 'Ward Al Taif', 'ورد الطائف', 'Rose of Taif', 'rose', 'ALFARAS', 'alfaras', 'ALF-WRD-001', '820 AH', 'Taif, Arabia', 15800, '[{"ml":20,"price":8000},{"ml":50,"price":15800},{"ml":100,"price":28000}]', 'EDP', 4.9, 423, 0, 0, 'rose', '["Taif Rose","Saffron","Bergamot"]', '["Damask Rose","Oud","Sandalwood"]', '["Musk","Amber","Vanilla"]', 'Grown in the mountain gardens of Taif at 1800 meters above sea level, where roses have bloomed since the time of the Prophet. The most sacred rose in Arabia.', 'The Taif rose blooms for only 3 weeks each year, at dawn, before the desert sun can claim its oils. Our farmers have harvested this garden since 820 AH.', 'تتفتح وردة الطائف لثلاثة أسابيع فقط كل عام، عند الفجر، قبل أن تستولي شمس الصحراء على زيوتها.', 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=600&h=800&fit=crop', '#8B2252'),
(5, 'Qamar Al Ward', 'قمر الورد', 'Moon Rose', 'rose', 'ALFARAS', 'alfaras', 'ALF-WRD-002', '956 AH', 'Persia & Arabia', 12500, '[{"ml":30,"price":7500},{"ml":50,"price":12500},{"ml":100,"price":22000}]', 'EDP', 4.8, 289, 1, 0, 'rose', '["Persian Rose","Jasmine","Neroli"]', '["Taif Rose","Iris","Musk"]', '["White Amber","Sandalwood","Vetiver"]', 'A composition conceived for moonlit garden ceremonies in the Persian court. Qamar Al Ward is worn by women at dawn and dusk, never in daylight.', 'A Persian court poet described this scent as "the garden after the moon has kissed it." The formula was smuggled from Isfahan to Mecca in a scholar\'s robes.', 'وصف شاعر فارسي هذا العطر بأنه "الحديقة بعد أن قبّلها القمر". نُقلت الوصفة من أصفهان إلى مكة المكرمة في أردية عالم.', 'https://images.unsplash.com/photo-1587017539504-67cfbddac569?w=600&h=800&fit=crop', '#8B2252'),
(6, 'Anbar Al Aswad', 'عنبر الأسود', 'Black Amber', 'amber', 'ALFARAS', 'alfaras', 'ALF-ANB-001', '788 AH', 'Zanzibar & Yemen', 22000, '[{"ml":20,"price":10000},{"ml":50,"price":22000},{"ml":100,"price":38000}]', 'Extrait', 4.9, 156, 0, 0, 'amber', '["Black Pepper","Cardamom","Saffron"]', '["Labdanum","Ambergris","Oud"]', '["Dark Amber","Musk","Frankincense"]', 'Anbar Al Aswad is the darkest amber in the ALFARAS treasury, sourced from ancient resin deposits along the frankincense road between Zanzibar and the Yemeni coast.', 'Amber was once weighed against gold in the spice markets of Aden. ALFARAS acquired this ancient stockpile from a merchant family who had kept it sealed since 788 AH.', 'كان العنبر يوازن الذهب وزناً في أسواق التوابل في عدن. استحوذت الفرس على هذا المخزون العتيق من عائلة تجار احتفظت به مختوماً منذ ٧٨٨ هجرية.', 'https://images.unsplash.com/photo-1608248543803-ba4f8c70ae0b?w=600&h=800&fit=crop', '#C49B3A'),
(7, 'Anbar Al Dhahab', 'عنبر الذهب', 'Golden Amber', 'amber', 'ALFARAS', 'alfaras', 'ALF-ANB-002', '1024 AH', 'Oman', 16500, '[{"ml":30,"price":9000},{"ml":50,"price":16500},{"ml":100,"price":30000}]', 'Extrait', 4.8, 201, 0, 0, 'amber', '["Frankincense","Bergamot","Ginger"]', '["Amber Resin","Benzoin","Beeswax"]', '["Sandalwood","Vanilla","Musk"]', 'Golden, warm, and ancient. Anbar Al Dhahab evokes the warmth of a desert at sunset, where caravans once rested and merchants traded in secrets.', 'The Omani formula masters who blended this composition were known as "the alchemists of scent." They believed amber was sunlight captured in earth over millennia.', 'اعتقد أساتذة التركيب العمانيون أن العنبر هو ضوء الشمس محبوس في الأرض على مدى آلاف السنين.', 'https://images.unsplash.com/photo-1619994403073-2cec844b8e63?w=600&h=800&fit=crop', '#C49B3A'),
(8, 'Misk Al Abyad', 'مسك الأبيض', 'White Musk', 'musk', 'ALFARAS', 'alfaras', 'ALF-MSK-001', '902 AH', 'Arabian Peninsula', 9800, '[{"ml":30,"price":5500},{"ml":50,"price":9800},{"ml":100,"price":17500}]', 'EDP', 4.7, 534, 0, 0, 'musk', '["White Flowers","Bergamot","Light Aldehydes"]', '["White Musk","Iris","Rose"]', '["Sandalwood","Amber","Vanilla"]', 'The Prophet declared musk to be the finest of all fragrances. Misk Al Abyad is ALFARAS\'s interpretation of pure divine refinement — clean, sacred, and eternal.', 'Worn by scholars and saints throughout history. This musk formula was transcribed in a medieval manuscript found in the library of Córdoba.', 'ارتداه العلماء والأولياء عبر التاريخ. تمت كتابة هذه الوصفة في مخطوطة من القرون الوسطى وُجدت في مكتبة قرطبة.', 'https://images.unsplash.com/photo-1523293182086-7651a899d37f?w=600&h=800&fit=crop', '#7B7BAA'),
(9, 'Misk Al Aswad', 'مسك الأسود', 'Black Musk', 'musk', 'ALFARAS', 'alfaras', 'ALF-MSK-002', '1150 AH', 'Harar, Africa', 13500, '[{"ml":15,"price":7000},{"ml":30,"price":13500},{"ml":50,"price":22000}]', 'Extrait', 4.9, 178, 1, 0, 'musk', '["Black Pepper","Smoky Incense","Cardamom"]', '["Black Musk","Oud","Dark Amber"]', '["Vetiver","Labdanum","Smoke"]', 'Dark, mysterious, and commanding. Black Musk was the chosen scent of African sultans who ruled the incense trade routes. It announces presence before words are spoken.', 'Sourced from the ancient perfume markets of Harar, where traders gathered from three continents. This musk has been worn by rulers of lands now forgotten.', 'مصدره من أسواق العطور القديمة في هرر، حيث كان التجار يجتمعون من ثلاث قارات.', 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?w=600&h=800&fit=crop', '#7B7BAA'),
(10, 'Bakhoor Al Sultani', 'بخور السلطاني', 'The Sultan\'s Bakhoor', 'bakhoor', 'ALFARAS', 'alfaras', 'ALF-BKH-001', '1089 AH', 'Oman & India', 8500, '[{"ml":100,"price":4500},{"ml":200,"price":8500}]', 'Bakhoor', 5.0, 672, 0, 0, 'bakhoor', '["Sandalwood Chips","Oud Wood","Rose Petals"]', '["Frankincense","Benzoin","Ambergris"]', '["Musk","Vanilla","Dark Resin"]', 'Bakhoor is not a perfume — it is a ceremony. Burned in the courts of sultans to consecrate gatherings and honor sacred occasions. The smoke carries prayers upward.', 'This formula was used to perfume the royal court of Muscat before every audience with the Imam. The recipe was sealed in wax and locked in a silver box for 300 years.', 'استُخدمت هذه الوصفة لتعطير البلاط الملكي في مسقط قبل كل مثول أمام الإمام. أُحكم إغلاق الوصفة بالشمع وقُفلت في صندوق فضي لمدة ٣٠٠ عام.', 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600&h=800&fit=crop', '#6B5A2D'),
(11, 'Dukhan Al Arabi', 'دخان العربي', 'Arabian Smoke', 'bakhoor', 'ALFARAS', 'alfaras', 'ALF-BKH-002', '1203 AH', 'Yemen & Somalia', 6500, '[{"ml":100,"price":3500},{"ml":200,"price":6500}]', 'Bakhoor', 4.8, 398, 0, 0, 'bakhoor', '["Myrrh","Frankincense","Oud Chips"]', '["Benzoin","Styrax","Labdanum"]', '["Honey","Amber","Dark Resin"]', 'The sacred smoke of Dukhan Al Arabi filled the halls of Yemeni palaces and Somali mosques for centuries. Its smoke is said to carry intent toward heaven.', 'Yemeni bakhoor traditions date to the Queen of Sheba, who reportedly sent incense caravans to Jerusalem. This formula traces to those ancient routes.', 'تعود تقاليد البخور اليمني إلى ملكة سبأ، التي يُقال إنها أرسلت قوافل البخور إلى القدس. تعود هذه الوصفة إلى تلك الطرق القديمة.', 'https://images.unsplash.com/photo-1585386959984-a4155224a1ad?w=600&h=800&fit=crop', '#6B5A2D'),
(12, 'Anbar Al Kaif', 'عنبر الكيف', 'Amber of Ecstasy', 'amber', 'ALFARAS', 'alfaras', 'ALF-ANB-003', '867 AH', 'Ethiopia & Oman', 19500, '[{"ml":25,"price":10000},{"ml":50,"price":19500},{"ml":100,"price":35000}]', 'Extrait', 4.9, 143, 1, 0, 'amber', '["Ethiopian Coffee","Cardamom","Clove"]', '["Amber Resin","Rose","Oud"]', '["Ambergris","Vanilla","Dark Musk"]', 'An ecstatic composition blending Ethiopian coffee resins with the finest Omani amber. Kaif — the Arabic word for ecstasy — is the only word that captures its effect.', 'Traded at the port of Berbera where African and Arabian perfume cultures converged. An Ethiopian merchant and an Omani perfumer created this together in 867 AH.', 'أُتيح تداوله في ميناء بربرة حيث التقت ثقافتا العطور الأفريقية والعربية. ابتكره معاً تاجر إثيوبي وعطار عماني عام ٨٦٧ هجرية.', 'https://images.unsplash.com/photo-1541643600914-78b084683702?w=600&h=800&fit=crop', '#C49B3A');
