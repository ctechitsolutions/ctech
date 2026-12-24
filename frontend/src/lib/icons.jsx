import {
  Award, BookOpen, Briefcase, Code, Compass, FileText, GraduationCap, Headset, Laptop, MessagesSquare,
  Rocket, Search, Send, Target, UserCheck, Users,
} from 'lucide-react'

// Names are stored in the database, so keep existing keys when adding new ones.
export const ICONS = {
  briefcase: Briefcase, 'file-text': FileText, 'user-check': UserCheck, send: Send, messages: MessagesSquare,
  compass: Compass, users: Users, graduation: GraduationCap, target: Target, search: Search, award: Award,
  book: BookOpen, rocket: Rocket, headset: Headset, laptop: Laptop, code: Code,
}
export function ServiceIcon({ name, ...props }) {
  const Icon = ICONS[name] || Briefcase
  return <Icon aria-hidden="true" {...props} />
}
