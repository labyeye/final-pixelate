import { AtSign, Briefcase, Building2, Calendar, CircleDot, FileText, Globe, Hash, IndianRupee, Lock, type LucideIcon, Mail, MapPin, Package, Pencil, Phone, Tag, User } from "lucide-react";

// First match wins, so specific words sit above general ones.
const RULES: Array<[RegExp, LucideIcon]> = [
  [/password|otp/i, Lock],
  [/e-?mail/i, Mail],
  [/phone|mobile|whatsapp/i, Phone],
  [/website|url|link|domain/i, Globe],
  [/date|month|year|deadline|duration|since/i, Calendar],
  [/amount|price|salary|cost|budget|rate|total|paid|fee|discount|tax/i, IndianRupee],
  [/address|city|state|location|pin\b|pin code/i, MapPin],
  [/\bpan\b|gstin|gst number|aadha|\bid\b|number|quantity|code|upi|account/i, Hash],
  [/company|client|vendor|department|industry|bank/i, Building2],
  [/project|role|designation|job|experience|position/i, Briefcase],
  [/note|description|message|detail|remark|terms|content/i, FileText],
  [/product|item|service/i, Package],
  [/status|type|priority|mode|method/i, CircleDot],
  [/tag|category|source/i, Tag],
  [/name|contact|member|person|assign/i, User],
  [/username|handle/i, AtSign],
];

export const labelIcon = (text: string): LucideIcon => RULES.find(([re]) => re.test(text))?.[1] ?? Pencil;
