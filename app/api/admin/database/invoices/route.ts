import { NextRequest, NextResponse } from 'next/server'
import db from '@/config/database'

export async function GET(request: NextRequest) {
  try {
    // Get all invoices with user information
    const invoices = await db('invoices as i')
      .leftJoin('users as u', 'i.user_id', 'u.id')
      .select(
        'i.id',
        'i.invoice_number',
        'i.status',
        'i.subtotal',
        'i.tax_amount',
        'i.total_amount',
        'i.currency',
        'i.issue_date',
        'i.due_date',
        'i.paid_date',
        'i.created_at',
        'u.id as user_id',
        'u.email as user_email',
        'u.first_name',
        'u.last_name'
      )
      .orderBy('i.created_at', 'desc')

    // Transform data for admin panel
    const transformedInvoices = invoices.map(invoice => ({
      id: invoice.invoice_number,
      invoice_number: invoice.invoice_number,
      user_id: invoice.user_id,
      user_email: invoice.user_email,
      user_name: `${invoice.first_name} ${invoice.last_name}`,
      amount: parseFloat(invoice.total_amount || '0'),
      subtotal: parseFloat(invoice.subtotal || '0'),
      tax_amount: parseFloat(invoice.tax_amount || '0'),
      currency: invoice.currency || 'USD',
      status: invoice.status,
      issue_date: invoice.issue_date,
      due_date: invoice.due_date,
      paid_date: invoice.paid_date,
      created_at: invoice.created_at
    }))

    return NextResponse.json({
      success: true,
      data: {
        invoices: transformedInvoices,
        total: transformedInvoices.length,
        paid: transformedInvoices.filter(i => i.status === 'paid').length,
        pending: transformedInvoices.filter(i => i.status === 'sent').length,
        overdue: transformedInvoices.filter(i => i.status === 'overdue').length,
        totalAmount: transformedInvoices.reduce((sum, inv) => sum + inv.amount, 0)
      }
    })

  } catch (error) {
    console.error('Admin Invoices API Error:', error)
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch invoices data'
    }, { status: 500 })
  }
}
