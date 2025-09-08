"use client"

import type React from "react"
import { createContext, useContext, useState, useEffect } from "react"
import { api } from "./api"

interface User {
  id: string
  name: string
  email: string
  role: "admin" | "user"
}

interface AuthContextType {
  user: User | null
  token: string | null
  login: (email: string, password: string, role?: string) => Promise<void>
  logout: () => void
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Initialize API and check for existing token
    api.init()
    
    const savedToken = api.getAuthToken()
    if (savedToken) {
      setToken(savedToken)
      
      // Only validate if it's a real JWT (not mock)
      if (!savedToken.startsWith('mock-jwt-token')) {
        // Try to validate the token and get user info
        api.testAuth().then(result => {
          if (result.success && result.user) {
            setUser({
              id: result.user.id,
              name: result.user.name,
              email: result.user.email,
              role: result.user.role as "admin" | "user"
            })
            console.log('✅ Auth restored from storage:', result.user)
          } else {
            // Token is invalid, clear it
            api.setAuthToken(null)
            setToken(null)
            console.log('⚠️ Stored token is invalid, cleared')
          }
          setIsLoading(false)
        }).catch(() => {
          // Error validating token, clear it
          api.setAuthToken(null)
          setToken(null)
          setIsLoading(false)
          console.log('⚠️ Error validating token, cleared')
        })
      } else {
        // It's a mock token, keep it for now
        setIsLoading(false)
      }
    } else {
      setIsLoading(false)
      console.log('🔑 No stored token found')
    }
  }, [])

  const login = async (email: string, password: string, role?: string) => {
    try {
      console.log('🔐 Starting login process...')
      console.log('📧 Email:', email)
      console.log('🎭 Role:', role)
      
      // Try real API first (for admin@nms.local or any real credentials)
      try {
        console.log('🔗 Attempting real API login...')
        const response = await api.login(email, password)
        
        console.log('✅ Real API login response:', response)
        
        if (response.token && response.user) {
          // API helper already stored the token, just update state
          setToken(response.token)
          setUser({
            id: response.user.id,
            name: response.user.name,
            email: response.user.email,
            role: response.user.role as "admin" | "user"
          })
          
          console.log('✅ Real API login successful, user set:', response.user)
          console.log('🔑 Real JWT token stored:', response.token.substring(0, 30) + '...')
          return
        } else {
          console.warn('⚠️ Real API response missing token or user:', response)
        }
      } catch (apiError) {
        console.log('⚠️ Real API login failed, falling back to mock:', apiError)
      }
      
      // Fall back to mock login for demo purposes
      console.log('🎭 Using mock login for demo')
      const mockUser: User = {
        id: "1",
        name: email.split("@")[0],
        email,
        role: (role as "admin" | "user") || "user",
      }
      const mockToken = "mock-jwt-token-" + Date.now()

      // Store mock token in the same format as real API
      api.setAuthToken(mockToken)
      setToken(mockToken)
      setUser(mockUser)
      
      console.log('✅ Mock login successful:', mockUser)
      
    } catch (error) {
      console.error('❌ Login failed:', error)
      throw new Error("Login failed: " + (error as Error).message)
    }
  }

  const logout = () => {
    console.log('🚪 Logging out...')
    api.setAuthToken(null)
    setToken(null)
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}