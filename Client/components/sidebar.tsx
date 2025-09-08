"use client"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Database, FileText, Home, Settings, Shield, Users, X } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"

interface SidebarProps {
  role: "admin" | "user"
  isOpen?: boolean
  onClose?: () => void
}

export function Sidebar({ role, isOpen = true, onClose }: SidebarProps) {
  const pathname = usePathname()

  const userNavItems = [
    {
      title: "Dashboard",
      href: "/user/dashboard",
      icon: Home,
    },
    {
      title: "Logs",
      href: "/user/logs",
      icon: FileText,
    },
  ]

  const adminNavItems = [
    {
      title: "Dashboard",
      href: "/admin/dashboard",
      icon: Home,
    },
    {
      title: "Node Management",
      href: "/admin/nodes",
      icon: Database,
    },
    {
      title: "Settings",
      href: "/admin/settings",
      icon: Settings,
    },
    {
      title: "Logs",
      href: "/admin/logs",
      icon: FileText,
    },
  ]

  const navItems = role === "admin" ? adminNavItems : userNavItems

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm md:hidden" onClick={onClose} />}

      {/* Sidebar */}
      <div
        className={cn(
          "fixed left-0 top-0 z-50 h-full w-64 border-r bg-background transition-transform duration-200 ease-in-out md:relative md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b px-4 md:justify-center">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
              <div className="w-4 h-4 bg-primary-foreground rounded-sm" />
            </div>
            <span className="font-semibold">Network Monitor</span>
          </div>
          <Button variant="ghost" size="icon" className="md:hidden" onClick={onClose} aria-label="Close sidebar">
            <X className="h-4 w-4" />
          </Button>
        </div>

        <ScrollArea className="flex-1 px-3 py-4">
          <div className="space-y-2">
            <div className="px-3 py-2">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                {role === "admin" ? <Shield className="h-4 w-4" /> : <Users className="h-4 w-4" />}
                {role === "admin" ? "Admin Panel" : "User Panel"}
              </div>
            </div>
            {navItems.map((item) => {
              const isActive = pathname === item.href
              return (
                <Button
                  key={item.href}
                  variant={isActive ? "secondary" : "ghost"}
                  className={cn("w-full justify-start gap-2", isActive && "bg-secondary text-secondary-foreground")}
                  asChild
                >
                  <Link href={item.href}>
                    <item.icon className="h-4 w-4" />
                    {item.title}
                  </Link>
                </Button>
              )
            })}
          </div>
        </ScrollArea>
      </div>
    </>
  )
}
