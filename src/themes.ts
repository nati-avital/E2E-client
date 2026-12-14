export type HomeLayout = "ring" | "list" | "soft" | "type";

export interface Design {
  id: string;
  name: string;
  tagline: string;
  description: string;
  layout: HomeLayout;
  swatch: string[];
}

export const designs: Design[] = [
  {
    id: "energy",
    name: "אנרגיה",
    tagline: "כהה, נאון וספורטיבי",
    description: "רקע כהה עם ירוק-ליים זוהר, מספרים גדולים וטבעת מוכנות. מכוון למתאמנים צעירים ולשימוש בחדר כושר.",
    layout: "ring",
    swatch: ["#0B0D10", "#1A1E24", "#C6FF3D"],
  },
  {
    id: "minimal",
    name: "מינימל",
    tagline: "נקי, בהיר וממוקד",
    description: "לבן, שחור וצבע הדגשה אחד. מבנה רשימות, הרבה אוויר ומינימום קישוטים – תחושה של כלי מקצועי.",
    layout: "list",
    swatch: ["#FFFFFF", "#F3F4F6", "#2F6BFF"],
  },
  {
    id: "calm",
    name: "רוגע",
    tagline: "חם, רך ומכוון בריאות",
    description: "גווני חול, מרווה וטרקוטה, פינות מעוגלות וצללים רכים. מתאים לקהל 40+ ולדגש על תנועתיות והתאוששות.",
    layout: "soft",
    swatch: ["#F6F1EA", "#6B8F71", "#D9825B"],
  },
  {
    id: "bold",
    name: "בולד",
    tagline: "טיפוגרפי, חד ונועז",
    description: "שחור, שמנת וכתום אות. כותרות ענק, קווים עבים ופינות חדות – שפה של מותג ספורט עם אופי.",
    layout: "type",
    swatch: ["#F2F0EB", "#111111", "#FF4D00"],
  },
  {
    id: "glass",
    name: "זכוכית",
    tagline: "פרימיום, שכבות ועומק",
    description: "גרדיאנט סגול-כחול עמוק עם כרטיסי זכוכית שקופים ודגשים ורודים-תכלת. תחושת מוצר פרימיום.",
    layout: "ring",
    swatch: ["#1B1145", "#3A2A8C", "#FF5FA2"],
  },
];

export const getDesign = (id: string | null | undefined): Design =>
  designs.find((d) => d.id === id) ?? designs[0];
