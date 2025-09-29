import { NextRequest, NextResponse } from 'next/server';
import db from '@/config/database';

export async function GET(request: NextRequest) {
  try {
    const invoices = await db('invoices')
      .select('*')
      .orderBy('created_at', 'desc');

    return NextResponse.json({
      success: true,
      data: {
        invoices: invoices.map(invoice => ({
          id: invoice.id,
          invoice_number: invoice.invoice_number,
          status: invoice.status,
          total_amount: parseFloat(invoice.total_amount),
          due_date: invoice.due_date,
          created_at: invoice.created_at,
          user_id: invoice.user_id
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch invoices'
    }, { status: 500 });
  }
}