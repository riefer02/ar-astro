import { Home, FolderGit2, BookOpen, Mail } from "lucide-react";

export const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/work/", label: "Work", icon: FolderGit2 },
  { href: "/posts/", label: "Writing", icon: BookOpen },
  { href: "/contact/", label: "Contact", icon: Mail },
] as const;
