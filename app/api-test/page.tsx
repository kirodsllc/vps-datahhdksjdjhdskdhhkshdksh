'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, CheckCircle, XCircle, Server, CreditCard, HardDrive, User, Zap, Power, PowerOff } from 'lucide-react'

interface TestResult {
  success: boolean
  data?: any
  error?: string
  timestamp: string
  duration?: number
}

interface ApiCredentials {
  apiUrl: string
  apiKey: string
}

export default function ApiTestPage() {
  const [credentials, setCredentials] = useState<ApiCredentials>({
    apiUrl: 'https://beta.api.datawagon.com/api',
    apiKey: '' // User must enter their own API key
  })
  
  const [testResults, setTestResults] = useState<Record<string, TestResult>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>({})
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'testing' | 'success' | 'error'>('idle')

  const updateCredential = (key: keyof ApiCredentials, value: string) => {
    setCredentials(prev => ({ ...prev, [key]: value }))
  }

  const testApiEndpoint = async (endpoint: string, method: 'GET' | 'POST' = 'GET', data?: any) => {
    const testKey = endpoint.replace(/\//g, '_')
    setLoading(prev => ({ ...prev, [testKey]: true }))
    
    const startTime = Date.now()
    
    try {
      // Call the internal Next.js API routes directly
      const apiUrl = `/api/datawagon${endpoint}`
      
      const response = await fetch(apiUrl, {
        method: method.toUpperCase(),
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': credentials.apiKey, // Pass API key in header
        },
        body: data ? JSON.stringify(data) : undefined
      })
      
      const result = await response.json()
      const duration = Date.now() - startTime
      
      setTestResults(prev => ({
        ...prev,
        [testKey]: {
          success: result.success || response.ok,
          data: result.data || result,
          error: result.error || (!response.ok ? `HTTP ${response.status}` : undefined),
          timestamp: new Date().toISOString(),
          duration
        }
      }))
    } catch (error) {
      const duration = Date.now() - startTime
      setTestResults(prev => ({
        ...prev,
        [testKey]: {
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
          duration
        }
      }))
    } finally {
      setLoading(prev => ({ ...prev, [testKey]: false }))
    }
  }

  const testConnection = async () => {
    setConnectionStatus('testing')
    
    try {
      const response = await fetch('/api/datawagon/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': credentials.apiKey, // Pass API key in header
        },
        body: JSON.stringify({
          endpoint: '/user',
          method: 'GET',
          credentials
        })
      })
      
      const result = await response.json()
      setConnectionStatus(result.success ? 'success' : 'error')
      
      if (result.success) {
        setTestResults(prev => ({
          ...prev,
          connection: {
            success: true,
            data: result.data,
            timestamp: new Date().toISOString()
          }
        }))
      } else {
        setTestResults(prev => ({
          ...prev,
          connection: {
            success: false,
            error: result.error,
            timestamp: new Date().toISOString()
          }
        }))
      }
    } catch (error) {
      setConnectionStatus('error')
      setTestResults(prev => ({
        ...prev,
        connection: {
          success: false,
          error: error instanceof Error ? error.message : 'Connection failed',
          timestamp: new Date().toISOString()
        }
      }))
    }
  }

  const renderTestResult = (result: TestResult) => {
    return (
      <div className="mt-4 p-4 border rounded-lg">
        <div className="flex items-center gap-2 mb-2">
          {result.success ? (
            <CheckCircle className="h-5 w-5 text-green-500" />
          ) : (
            <XCircle className="h-5 w-5 text-red-500" />
          )}
          <span className={`font-medium ${result.success ? 'text-green-700' : 'text-red-700'}`}>
            {result.success ? 'Success' : 'Failed'}
          </span>
          {result.duration && (
            <Badge variant="outline" className="ml-auto">
              {result.duration}ms
            </Badge>
          )}
        </div>
        
        {result.error && (
          <Alert className="mb-2">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{result.error}</AlertDescription>
          </Alert>
        )}
        
        {result.data && (
          <div className="bg-gray-50 p-3 rounded border">
            <pre className="text-sm overflow-auto max-h-64">
              {JSON.stringify(result.data, null, 2)}
            </pre>
          </div>
        )}
        
        <div className="text-xs text-gray-500 mt-2">
          Tested at: {new Date(result.timestamp).toLocaleString()}
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">DataWagon API Test Console</h1>
        <p className="text-gray-600">
          Test and validate your DataWagon API key and endpoints
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Credentials Panel */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Server className="h-5 w-5" />
                API Credentials
              </CardTitle>
              <CardDescription>
                Enter your DataWagon API key to test the connection
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="apiUrl">API URL</Label>
                <Input
                  id="apiUrl"
                  value={credentials.apiUrl}
                  onChange={(e) => updateCredential('apiUrl', e.target.value)}
                  placeholder="https://beta.api.datawagon.com/api"
                />
              </div>
              
              <div>
                <Label htmlFor="apiKey">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  value={credentials.apiKey}
                  onChange={(e) => updateCredential('apiKey', e.target.value)}
                  placeholder="Enter your API key"
                />
              </div>
              
              <Button 
                onClick={testConnection} 
                disabled={connectionStatus === 'testing' || !credentials.apiKey}
                className="w-full"
              >
                {connectionStatus === 'testing' ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing Connection...
                  </>
                ) : (
                  <>
                    <Zap className="mr-2 h-4 w-4" />
                    Test Connection
                  </>
                )}
              </Button>
              
              {connectionStatus === 'success' && (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    Connection successful! You can now test API endpoints.
                  </AlertDescription>
                </Alert>
              )}
              
              {connectionStatus === 'error' && (
                <Alert variant="destructive">
                  <XCircle className="h-4 w-4" />
                  <AlertDescription>
                    Connection failed. Please check your credentials.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Test Results Panel */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>API Endpoint Tests</CardTitle>
              <CardDescription>
                Test various DataWagon API endpoints and view responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="user" className="w-full">
                <TabsList className="grid w-full grid-cols-5">
                  <TabsTrigger value="user">User</TabsTrigger>
                  <TabsTrigger value="services">Services</TabsTrigger>
                  <TabsTrigger value="vps">VPS</TabsTrigger>
                  <TabsTrigger value="billing">Billing</TabsTrigger>
                  <TabsTrigger value="storage">Storage</TabsTrigger>
                </TabsList>
                
                <TabsContent value="user" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        <User className="h-4 w-4" />
                        User Information
                      </h3>
                      <p className="text-sm text-gray-600">Get your account details</p>
                    </div>
                    <Button
                      onClick={() => testApiEndpoint('/user')}
                      disabled={loading._user || !credentials.apiKey}
                      size="sm"
                    >
                      {loading._user ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Test'
                      )}
                    </Button>
                  </div>
                  {testResults._user && renderTestResult(testResults._user)}
                </TabsContent>
                
                <TabsContent value="services" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        <Server className="h-4 w-4" />
                        Services List
                      </h3>
                      <p className="text-sm text-gray-600">Get all your services</p>
                    </div>
                    <Button
                      onClick={() => testApiEndpoint('/services')}
                      disabled={loading._services || !credentials.apiKey}
                      size="sm"
                    >
                      {loading._services ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Test'
                      )}
                    </Button>
                  </div>
                  {testResults._services && renderTestResult(testResults._services)}
                </TabsContent>
                
                <TabsContent value="vps" className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold flex items-center gap-2">
                          <Server className="h-4 w-4" />
                          VPS List
                        </h3>
                        <p className="text-sm text-gray-600">Get all your VPS instances</p>
                      </div>
                      <Button
                        onClick={() => testApiEndpoint('/services/vps/v2')}
                        disabled={loading._services_vps_v2 || !credentials.apiKey}
                        size="sm"
                      >
                        {loading._services_vps_v2 ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Test'
                        )}
                      </Button>
                    </div>
                    {testResults._services_vps_v2 && renderTestResult(testResults._services_vps_v2)}
                  </div>
                </TabsContent>
                
                <TabsContent value="billing" className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          Invoices
                        </h3>
                        <p className="text-sm text-gray-600">Get your billing invoices</p>
                      </div>
                      <Button
                        onClick={() => testApiEndpoint('/billing/invoices')}
                        disabled={loading._billing_invoices || !credentials.apiKey}
                        size="sm"
                      >
                        {loading._billing_invoices ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Test'
                        )}
                      </Button>
                    </div>
                    {testResults._billing_invoices && renderTestResult(testResults._billing_invoices)}
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold flex items-center gap-2">
                          <CreditCard className="h-4 w-4" />
                          Products (VPS Group)
                        </h3>
                        <p className="text-sm text-gray-600">Get VPS products</p>
                      </div>
                      <Button
                        onClick={() => testApiEndpoint('/billing/products/1')}
                        disabled={loading._billing_products_1 || !credentials.apiKey}
                        size="sm"
                      >
                        {loading._billing_products_1 ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          'Test'
                        )}
                      </Button>
                    </div>
                    {testResults._billing_products_1 && renderTestResult(testResults._billing_products_1)}
                  </div>
                </TabsContent>
                
                <TabsContent value="storage" className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold flex items-center gap-2">
                        <HardDrive className="h-4 w-4" />
                        Block Storage
                      </h3>
                      <p className="text-sm text-gray-600">Get your block storage volumes</p>
                    </div>
                    <Button
                      onClick={() => testApiEndpoint('/storage/block')}
                      disabled={loading._storage_block || !credentials.apiKey}
                      size="sm"
                    >
                      {loading._storage_block ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        'Test'
                      )}
                    </Button>
                  </div>
                  {testResults._storage_block && renderTestResult(testResults._storage_block)}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* API Documentation */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>API Documentation</CardTitle>
          <CardDescription>
            Quick reference for DataWagon API endpoints
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">Authentication</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• API Key: Required in Authorization header</li>
                <li>• API Secret: Required in X-API-Secret header</li>
                <li>• Base URL: https://beta.api.datawagon.com/api</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2">Common Endpoints</h4>
              <ul className="text-sm space-y-1 text-gray-600">
                <li>• GET /user - User information</li>
                <li>• GET /services - All services</li>
                <li>• GET /services/vps/v2 - VPS instances</li>
                <li>• GET /billing/invoices - Billing invoices</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}