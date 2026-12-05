# ביומימיקרי – אתר חקר | תעשיידע

אתר סטטי (GitHub Pages) בכתובת https://taasiyeda.work/Biomimicry/ ללא ספריות חיצוניות וללא תהליך בנייה.

```
Biomimicry/
├── index.html        עמוד הבית: שער לחמשת בתי הגידול
├── habitat.html      תבנית אחת לכל בית גידול (?h=sea) ולחיפוש בכל האורגניזמים (ללא פרמטר)
├── organism.html     תבנית אחת לכל עמודי החקר (?id=shark)
├── css/              עיצוב: base (משותף), home, habitat, organism
├── js/core/          טעינת נתונים, שפות, הידר, רקעים, כרטיס אורגניזם, תמונות, שמירה במכשיר
├── js/components/    אזורי הגילוי, איך זה עובד, מילון החוקר, בדקו את עצמכם, מחברת, זום
├── js/pages/         לוגיקה לכל אחת משלוש התבניות
├── data/             כל התוכן העצמאי (JSON). ראו data/README.md
├── images/           חמשת כרטיסי בתי הגידול + images/<habitat>/ לתמונות האורגניזמים
├── assets/images/    לוגו ורקעים. הנחיות התמונות: assets/images/README.md
├── videos/           סרטונים מקומיים. ראו videos/README.md
├── fonts/            Rubik (עברית) ו-Noto Kufi Arabic (ערבית), מאוחסנים מקומית (OFL)
└── tools/            validate.mjs (בדיקת תקינות) · import-sheet.mjs + sheet-mapping.json (ייבוא CSV מקומי אופציונלי)
```

בדיקה מקומית: מתיקיית השורש של הריפו מריצים `python3 -m http.server` ופותחים את
`http://localhost:8000/Biomimicry/` (פתיחה ישירה של הקובץ ללא שרת אינה טוענת את הנתונים).

התקדמות החקר והמחברת של התלמידים נשמרות רק בדפדפן שלהם (localStorage). שום מידע לא נשלח לשרת.
