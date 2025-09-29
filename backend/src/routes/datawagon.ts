import express from 'express'
import axios from 'axios'
import { logger } from '@/utils/logger'

const router = express.Router()

// DataWagon API Configuration - get from environment at runtime
const getDatawagonConfig = () => ({
  apiBase: process.env.DATAWAGON_API_URL || 'https://beta.api.datawagon.com/api',
  apiKey: process.env.DATAWAGON_API_KEY
})

// Middleware to check API credentials
const checkApiCredentials = (req: express.Request, res: express.Response, next: express.NextFunction): void => {
  const { apiKey } = getDatawagonConfig()
  
  if (!apiKey) {
    res.status(500).json({
      success: false,
      error: 'DataWagon API key not configured'
    })
    return
  }
  next()
}

// Helper function to make DataWagon API requests
async function makeDatawagonRequest(endpoint: string, method: string = 'GET', data?: any) {
  try {
    const { apiBase, apiKey } = getDatawagonConfig()
    
    const config = {
      method,
      url: `${apiBase}${endpoint}`,
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
        'User-Agent': 'DataWagon-Backend/1.0'
      },
      data,
      timeout: 30000 // 30 seconds
    }

    const response = await axios(config)
    return {
      success: true,
      data: response.data,
      status: response.status
    }
  } catch (error: any) {
    logger.error('DataWagon API Error:', error.response?.data || error.message)
    
    return {
      success: false,
      error: error.response?.data?.error || error.message || 'API request failed',
      status: error.response?.status || 500
    }
  }
}

/**
 * @swagger
 * /api/datawagon/user:
 *   get:
 *     summary: Get DataWagon user information
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User information retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/user', checkApiCredentials, async (req, res) => {
  try {
    const result = await makeDatawagonRequest('/user')
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Get user error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/services:
 *   get:
 *     summary: Get all DataWagon services
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Services retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/services', checkApiCredentials, async (req, res) => {
  try {
    const result = await makeDatawagonRequest('/services')
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Get services error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/vps:
 *   get:
 *     summary: Get all VPS instances
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: VPS instances retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/vps', checkApiCredentials, async (req, res) => {
  try {
    const result = await makeDatawagonRequest('/services/vps/v2')
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Get VPS error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/vps/{id}:
 *   get:
 *     summary: Get specific VPS details
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: VPS ID
 *     responses:
 *       200:
 *         description: VPS details retrieved successfully
 *       400:
 *         description: Invalid VPS ID
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: VPS not found
 *       500:
 *         description: Server error
 */
router.get('/vps/:id', checkApiCredentials, async (req, res): Promise<void> => {
  try {
    const vpsId = parseInt(req.params.id)
    
    if (isNaN(vpsId) || vpsId <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid VPS ID'
      })
      return
    }

    const result = await makeDatawagonRequest(`/services/vps/v2/${vpsId}`)
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Get VPS details error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/vps/{id}/start:
 *   post:
 *     summary: Start a VPS
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: VPS ID
 *     responses:
 *       200:
 *         description: VPS started successfully
 *       400:
 *         description: Invalid VPS ID
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post('/vps/:id/start', checkApiCredentials, async (req, res): Promise<void> => {
  try {
    const vpsId = parseInt(req.params.id)
    
    if (isNaN(vpsId) || vpsId <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid VPS ID'
      })
      return
    }

    const result = await makeDatawagonRequest(`/services/vps/v2/${vpsId}/start`, 'POST')
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Start VPS error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/vps/{id}/stop:
 *   post:
 *     summary: Stop a VPS
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: VPS ID
 *     responses:
 *       200:
 *         description: VPS stopped successfully
 *       400:
 *         description: Invalid VPS ID
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post('/vps/:id/stop', checkApiCredentials, async (req, res): Promise<void> => {
  try {
    const vpsId = parseInt(req.params.id)
    
    if (isNaN(vpsId) || vpsId <= 0) {
      res.status(400).json({
        success: false,
        error: 'Invalid VPS ID'
      })
      return
    }

    const result = await makeDatawagonRequest(`/services/vps/v2/${vpsId}/powerOff`, 'POST')
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Stop VPS error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/billing/products/{gid}:
 *   get:
 *     summary: Get products by group ID
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: gid
 *         required: true
 *         schema:
 *           type: string
 *         description: Group ID
 *     responses:
 *       200:
 *         description: Products retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/billing/products/:gid', checkApiCredentials, async (req, res) => {
  try {
    const groupId = req.params.gid
    const result = await makeDatawagonRequest(`/billing/products/${groupId}`)
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Get billing products error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/invoices:
 *   get:
 *     summary: Get user invoices
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Invoices retrieved successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get('/invoices', checkApiCredentials, async (req, res) => {
  try {
    const result = await makeDatawagonRequest('/billing/invoices')
    
    if (result.success) {
      res.json({
        success: true,
        data: result.data
      })
    } else {
      res.status(result.status).json(result)
    }
  } catch (error) {
    logger.error('Get invoices error:', error)
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    })
  }
})

/**
 * @swagger
 * /api/datawagon/test-connection:
 *   get:
 *     summary: Test DataWagon API connection
 *     tags: [DataWagon]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Connection test successful
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Connection failed
 */
router.get('/test-connection', checkApiCredentials, async (req, res) => {
  try {
    const { apiBase, apiKey } = getDatawagonConfig()
    
    logger.info('Testing DataWagon API connection...')
    logger.info(`API Base URL: ${apiBase}`)
    logger.info(`API Key configured: ${apiKey ? 'Yes' : 'No'}`)
    
    const result = await makeDatawagonRequest('/user')
    
    if (result.success) {
      logger.info('DataWagon API connection test successful')
      res.json({
        success: true,
        message: 'DataWagon API connection successful',
        data: result.data
      })
    } else {
      logger.error('DataWagon API connection test failed:', result.error)
      res.status(result.status || 500).json({
        success: false,
        error: result.error
      })
    }
  } catch (error: any) {
    logger.error('DataWagon API connection test error:', error)
    res.status(500).json({
      success: false,
      error: error.message || 'Connection test failed'
    })
  }
})

export default router