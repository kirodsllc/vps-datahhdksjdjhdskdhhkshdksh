"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { 
  Code, 
  Server, 
  Users, 
  CreditCard, 
  HardDrive, 
  Network, 
  Database,
  Play,
  Square,
  RotateCcw,
  Monitor,
  Settings,
  FileText,
  Copy,
  CheckCircle
} from "lucide-react"

interface APIEndpoint {
  method: string
  path: string
  summary: string
  description?: string
  parameters?: any[]
  requestBody?: any
  responses?: any
  tags?: string[]
}

interface APISection {
  name: string
  description: string
  icon: any
  endpoints: APIEndpoint[]
}

export default function APIDocumentation() {
  const [selectedEndpoint, setSelectedEndpoint] = useState<APIEndpoint | null>(null)
  const [copiedCode, setCopiedCode] = useState<string | null>(null)
  const [testResponse, setTestResponse] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)

  // Mock API documentation data (in a real app, this would be parsed from the YAML file)
  const apiSections: APISection[] = [
    {
      name: "User Management",
      description: "User account and profile operations",
      icon: Users,
      endpoints: [
        {
          method: "GET",
          path: "/api/datawagon/user",
          summary: "Get user information",
          description: "Retrieve authenticated user's account details and profile information",
          responses: {
            200: "User details retrieved successfully",
            401: "Authentication required"
          },
          tags: ["User"]
        }
      ]
    },
    {
      name: "VPS Management",
      description: "Virtual Private Server operations and control",
      icon: Server,
      endpoints: [
        {
          method: "GET",
          path: "/api/datawagon/vps/{id}",
          summary: "Get VPS details",
          description: "Retrieve detailed information about a specific VPS instance",
          parameters: [
            { name: "id", type: "integer", required: true, description: "VPS ID" }
          ],
          responses: {
            200: "VPS details retrieved successfully",
            404: "VPS not found",
            401: "Authentication required"
          },
          tags: ["VPS"]
        },
        {
          method: "POST",
          path: "/api/datawagon/vps/{id}/power",
          summary: "Control VPS power state",
          description: "Start, stop, or restart a VPS instance",
          parameters: [
            { name: "id", type: "integer", required: true, description: "VPS ID" }
          ],
          requestBody: {
            action: { type: "string", enum: ["start", "stop", "restart"], required: true }
          },
          responses: {
            200: "Power action executed successfully",
            400: "Invalid action specified",
            404: "VPS not found"
          },
          tags: ["VPS", "Power"]
        },
        {
          method: "POST",
          path: "/api/datawagon/vps/{id}/rebuild",
          summary: "Rebuild VPS",
          description: "Reinstall the operating system on a VPS instance",
          parameters: [
            { name: "id", type: "integer", required: true, description: "VPS ID" }
          ],
          requestBody: {
            osid: { type: "integer", required: true, description: "Operating System ID" },
            password: { type: "string", required: true, description: "New root password" }
          },
          responses: {
            200: "VPS rebuild initiated successfully",
            400: "Invalid parameters",
            424: "Rebuild operation failed"
          },
          tags: ["VPS", "Rebuild"]
        },
        {
          method: "GET",
          path: "/api/datawagon/vps/{id}/stats/{timeframe}",
          summary: "Get VPS statistics",
          description: "Retrieve resource usage statistics for a VPS",
          parameters: [
            { name: "id", type: "integer", required: true, description: "VPS ID" },
            { name: "timeframe", type: "string", enum: ["hour", "day", "week", "month", "year"], required: true }
          ],
          responses: {
            200: "Statistics retrieved successfully",
            400: "Invalid timeframe",
            404: "VPS not found"
          },
          tags: ["VPS", "Statistics"]
        },
        {
          method: "GET",
          path: "/api/datawagon/vps/{id}/vnc",
          summary: "Get VNC access",
          description: "Retrieve VNC connection details for remote console access",
          parameters: [
            { name: "id", type: "integer", required: true, description: "VPS ID" }
          ],
          responses: {
            200: "VNC details retrieved (valid for 5 seconds)",
            404: "VPS not found"
          },
          tags: ["VPS", "Console"]
        }
      ]
    },
    {
      name: "Service Management",
      description: "General service operations and billing",
      icon: HardDrive,
      endpoints: [
        {
          method: "GET",
          path: "/api/datawagon/services",
          summary: "List all services",
          description: "Retrieve a list of all services associated with the account",
          responses: {
            200: "Services list retrieved successfully",
            401: "Authentication required"
          },
          tags: ["Services"]
        },
        {
          method: "GET",
          path: "/api/datawagon/services/{id}",
          summary: "Get service details",
          description: "Retrieve detailed information about a specific service",
          parameters: [
            { name: "id", type: "integer", required: true, description: "Service ID" }
          ],
          responses: {
            200: "Service details retrieved successfully",
            404: "Service not found"
          },
          tags: ["Services"]
        },
        {
          method: "DELETE",
          path: "/api/datawagon/services/{id}",
          summary: "Cancel service",
          description: "Request cancellation of a service",
          parameters: [
            { name: "id", type: "integer", required: true, description: "Service ID" }
          ],
          requestBody: {
            reason: { type: "string", description: "Cancellation reason" }
          },
          responses: {
            200: "Cancellation request submitted successfully",
            404: "Service not found"
          },
          tags: ["Services", "Billing"]
        }
      ]
    },
    {
      name: "Billing & Orders",
      description: "Billing operations and order management",
      icon: CreditCard,
      endpoints: [
        {
          method: "POST",
          path: "/api/datawagon/billing/order",
          summary: "Create new order",
          description: "Create a new order for VPS or other services",
          requestBody: {
            paymentmethod: { type: "string", required: true, description: "Payment method" },
            pid: { type: "array", items: "integer", required: true, description: "Product IDs" },
            billingcycle: { type: "array", items: "string", required: true, description: "Billing cycles" },
            domain: { type: "string", required: true, description: "Domain name" },
            rootpw: { type: "string", required: true, description: "Root password" }
          },
          responses: {
            200: "Order created successfully",
            400: "Invalid order data"
          },
          tags: ["Billing", "Orders"]
        }
      ]
    }
  ]

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedCode(type)
      setTimeout(() => setCopiedCode(null), 2000)
    } catch (err) {
      console.error('Failed to copy text: ', err)
    }
  }

  const generateCurlExample = (endpoint: APIEndpoint) => {
    const baseUrl = "https://your-domain.com"
    let curl = `curl -X ${endpoint.method} "${baseUrl}${endpoint.path}"`
    
    // Add headers
    curl += ` \\\n  -H "Content-Type: application/json"`
    curl += ` \\\n  -H "Authorization: Bearer YOUR_API_KEY"`
    
    // Add request body for POST/PUT/PATCH
    if (endpoint.requestBody && ['POST', 'PUT', 'PATCH'].includes(endpoint.method)) {
      const exampleBody = Object.keys(endpoint.requestBody).reduce((acc: any, key) => {
        const field = endpoint.requestBody[key]
        if (field.type === 'string') {
          acc[key] = field.enum ? field.enum[0] : `example_${key}`
        } else if (field.type === 'integer') {
          acc[key] = 123
        } else if (field.type === 'array') {
          acc[key] = field.items === 'integer' ? [123] : ['example']
        }
        return acc
      }, {})
      
      curl += ` \\\n  -d '${JSON.stringify(exampleBody, null, 2)}'`
    }
    
    return curl
  }

  const generateJavaScriptExample = (endpoint: APIEndpoint) => {
    const path = endpoint.path.replace(/{(\w+)}/g, '${$1}')
    let js = `// ${endpoint.summary}\n`
    js += `const response = await fetch('${path}', {\n`
    js += `  method: '${endpoint.method}',\n`
    js += `  headers: {\n`
    js += `    'Content-Type': 'application/json',\n`
    js += `    'Authorization': 'Bearer YOUR_API_KEY'\n`
    js += `  }`
    
    if (endpoint.requestBody && ['POST', 'PUT', 'PATCH'].includes(endpoint.method)) {
      js += `,\n  body: JSON.stringify({\n`
      Object.keys(endpoint.requestBody).forEach((key, index, array) => {
        const field = endpoint.requestBody[key]
        let value = `"example_${key}"`
        if (field.type === 'integer') value = '123'
        if (field.type === 'array') value = field.items === 'integer' ? '[123]' : '["example"]'
        if (field.enum) value = `"${field.enum[0]}"`
        
        js += `    ${key}: ${value}`
        if (index < array.length - 1) js += ','
        js += '\n'
      })
      js += `  })`
    }
    
    js += `\n});\n\n`
    js += `const data = await response.json();\n`
    js += `console.log(data);`
    
    return js
  }

  const testEndpoint = async (endpoint: APIEndpoint) => {
    setIsLoading(true)
    setTestResponse(null)
    
    try {
      // This is a mock test - in a real implementation, you'd make actual API calls
      await new Promise(resolve => setTimeout(resolve, 1000))
      
      const mockResponse = {
        success: true,
        data: {
          message: `Mock response for ${endpoint.method} ${endpoint.path}`,
          timestamp: new Date().toISOString(),
          endpoint: endpoint.summary
        }
      }
      
      setTestResponse(mockResponse)
    } catch (error) {
      setTestResponse({
        success: false,
        error: 'Test request failed'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getMethodColor = (method: string) => {
    const colors: { [key: string]: string } = {
      GET: "bg-green-100 text-green-800 border-green-200",
      POST: "bg-blue-100 text-blue-800 border-blue-200",
      PUT: "bg-yellow-100 text-yellow-800 border-yellow-200",
      DELETE: "bg-red-100 text-red-800 border-red-200",
      PATCH: "bg-purple-100 text-purple-800 border-purple-200"
    }
    return colors[method] || "bg-gray-100 text-gray-800 border-gray-200"
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground">Datawagon API Documentation</h1>
          <p className="text-muted-foreground mt-2">
            Comprehensive API documentation for managing VPS services, billing, and user accounts
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* API Sections Sidebar */}
          <div className="lg:col-span-1">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="h-5 w-5 mr-2" />
                  API Sections
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[600px]">
                  {apiSections.map((section, sectionIndex) => (
                    <div key={sectionIndex} className="mb-6">
                      <div className="flex items-center mb-3">
                        <section.icon className="h-4 w-4 mr-2 text-primary" />
                        <h3 className="font-semibold text-sm">{section.name}</h3>
                      </div>
                      <p className="text-xs text-muted-foreground mb-3">{section.description}</p>
                      
                      <div className="space-y-2">
                        {section.endpoints.map((endpoint, endpointIndex) => (
                          <div
                            key={endpointIndex}
                            className={`p-2 rounded-md cursor-pointer transition-colors ${
                              selectedEndpoint === endpoint 
                                ? 'bg-primary/10 border border-primary/20' 
                                : 'hover:bg-muted/50'
                            }`}
                            onClick={() => setSelectedEndpoint(endpoint)}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <Badge 
                                variant="outline" 
                                className={`text-xs ${getMethodColor(endpoint.method)}`}
                              >
                                {endpoint.method}
                              </Badge>
                            </div>
                            <p className="text-xs font-medium">{endpoint.summary}</p>
                            <p className="text-xs text-muted-foreground font-mono">
                              {endpoint.path}
                            </p>
                          </div>
                        ))}
                      </div>
                      
                      {sectionIndex < apiSections.length - 1 && <Separator className="mt-4" />}
                    </div>
                  ))}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Endpoint Details */}
          <div className="lg:col-span-2">
            {selectedEndpoint ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <Badge 
                        variant="outline" 
                        className={getMethodColor(selectedEndpoint.method)}
                      >
                        {selectedEndpoint.method}
                      </Badge>
                      <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                        {selectedEndpoint.path}
                      </code>
                    </div>
                    <Button
                      onClick={() => testEndpoint(selectedEndpoint)}
                      disabled={isLoading}
                      size="sm"
                    >
                      {isLoading ? (
                        <RotateCcw className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 mr-2" />
                      )}
                      Test API
                    </Button>
                  </div>
                  <CardTitle>{selectedEndpoint.summary}</CardTitle>
                  {selectedEndpoint.description && (
                    <CardDescription>{selectedEndpoint.description}</CardDescription>
                  )}
                </CardHeader>
                
                <CardContent>
                  <Tabs defaultValue="overview" className="w-full">
                    <TabsList className="grid w-full grid-cols-4">
                      <TabsTrigger value="overview">Overview</TabsTrigger>
                      <TabsTrigger value="parameters">Parameters</TabsTrigger>
                      <TabsTrigger value="examples">Examples</TabsTrigger>
                      <TabsTrigger value="responses">Responses</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                      <div>
                        <h4 className="font-semibold mb-2">Endpoint Information</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <Label>Method</Label>
                            <p className="font-mono">{selectedEndpoint.method}</p>
                          </div>
                          <div>
                            <Label>Path</Label>
                            <p className="font-mono">{selectedEndpoint.path}</p>
                          </div>
                        </div>
                      </div>
                      
                      {selectedEndpoint.tags && (
                        <div>
                          <h4 className="font-semibold mb-2">Tags</h4>
                          <div className="flex flex-wrap gap-2">
                            {selectedEndpoint.tags.map((tag, index) => (
                              <Badge key={index} variant="secondary">{tag}</Badge>
                            ))}
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="parameters" className="space-y-4">
                      {selectedEndpoint.parameters && selectedEndpoint.parameters.length > 0 ? (
                        <div>
                          <h4 className="font-semibold mb-3">Path Parameters</h4>
                          <div className="space-y-3">
                            {selectedEndpoint.parameters.map((param, index) => (
                              <div key={index} className="border rounded-lg p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <code className="text-sm font-mono">{param.name}</code>
                                  <div className="flex items-center space-x-2">
                                    <Badge variant="outline">{param.type}</Badge>
                                    {param.required && (
                                      <Badge variant="destructive" className="text-xs">Required</Badge>
                                    )}
                                  </div>
                                </div>
                                <p className="text-sm text-muted-foreground">{param.description}</p>
                                {param.enum && (
                                  <div className="mt-2">
                                    <Label className="text-xs">Allowed values:</Label>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {param.enum.map((value: string, i: number) => (
                                        <code key={i} className="text-xs bg-muted px-1 py-0.5 rounded">
                                          {value}
                                        </code>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}

                      {selectedEndpoint.requestBody && (
                        <div>
                          <h4 className="font-semibold mb-3">Request Body</h4>
                          <div className="space-y-3">
                            {Object.entries(selectedEndpoint.requestBody).map(([key, field]: [string, any]) => (
                              <div key={key} className="border rounded-lg p-3">
                                <div className="flex items-center justify-between mb-2">
                                  <code className="text-sm font-mono">{key}</code>
                                  <div className="flex items-center space-x-2">
                                    <Badge variant="outline">{field.type}</Badge>
                                    {field.required && (
                                      <Badge variant="destructive" className="text-xs">Required</Badge>
                                    )}
                                  </div>
                                </div>
                                <p className="text-sm text-muted-foreground">{field.description}</p>
                                {field.enum && (
                                  <div className="mt-2">
                                    <Label className="text-xs">Allowed values:</Label>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {field.enum.map((value: string, i: number) => (
                                        <code key={i} className="text-xs bg-muted px-1 py-0.5 rounded">
                                          {value}
                                        </code>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="examples" className="space-y-4">
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">cURL Example</h4>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(generateCurlExample(selectedEndpoint), 'curl')}
                          >
                            {copiedCode === 'curl' ? (
                              <CheckCircle className="h-4 w-4 mr-2" />
                            ) : (
                              <Copy className="h-4 w-4 mr-2" />
                            )}
                            Copy
                          </Button>
                        </div>
                        <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                          <code>{generateCurlExample(selectedEndpoint)}</code>
                        </pre>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-semibold">JavaScript Example</h4>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => copyToClipboard(generateJavaScriptExample(selectedEndpoint), 'js')}
                          >
                            {copiedCode === 'js' ? (
                              <CheckCircle className="h-4 w-4 mr-2" />
                            ) : (
                              <Copy className="h-4 w-4 mr-2" />
                            )}
                            Copy
                          </Button>
                        </div>
                        <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                          <code>{generateJavaScriptExample(selectedEndpoint)}</code>
                        </pre>
                      </div>
                    </TabsContent>

                    <TabsContent value="responses" className="space-y-4">
                      {selectedEndpoint.responses && (
                        <div>
                          <h4 className="font-semibold mb-3">Response Codes</h4>
                          <div className="space-y-3">
                            {Object.entries(selectedEndpoint.responses).map(([code, description]: [string, any]) => (
                              <div key={code} className="flex items-start space-x-3 p-3 border rounded-lg">
                                <Badge 
                                  variant={code.startsWith('2') ? 'default' : 'destructive'}
                                  className="mt-0.5"
                                >
                                  {code}
                                </Badge>
                                <p className="text-sm">{description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {testResponse && (
                        <div>
                          <h4 className="font-semibold mb-3">Test Response</h4>
                          <pre className="bg-muted p-4 rounded-lg text-sm overflow-x-auto">
                            <code>{JSON.stringify(testResponse, null, 2)}</code>
                          </pre>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            ) : (
              <Card>
                <CardContent className="flex items-center justify-center h-96">
                  <div className="text-center">
                    <Code className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold mb-2">Select an API Endpoint</h3>
                    <p className="text-muted-foreground">
                      Choose an endpoint from the sidebar to view detailed documentation, examples, and test the API.
                    </p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}