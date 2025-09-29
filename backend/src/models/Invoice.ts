import { db } from '@/config/database';

export interface Invoice {
  id?: number;
  user_id: number;
  order_id?: number;
  invoice_number: string;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  issue_date: string;
  due_date: string;
  paid_date?: string;
  line_items: any[];
  billing_address?: any;
  notes?: string;
  payment_method?: string;
  payment_reference?: string;
  created_at?: string;
  updated_at?: string;
}

export interface CreateInvoiceData {
  user_id: number;
  order_id?: number;
  invoice_number: string;
  subtotal: number;
  tax_amount?: number;
  total_amount: number;
  currency?: string;
  issue_date: string;
  due_date: string;
  line_items: any[];
  billing_address?: any;
  notes?: string;
}

export class InvoiceModel {
  static async create(data: CreateInvoiceData): Promise<Invoice> {
    const [invoice] = await db('invoices')
      .insert({
        ...data,
        tax_amount: data.tax_amount || 0,
        currency: data.currency || 'USD',
        status: 'draft'
      })
      .returning('*');
    
    return invoice;
  }

  static async findById(id: number): Promise<Invoice | null> {
    const invoice = await db('invoices')
      .where({ id })
      .first();
    
    return invoice || null;
  }

  static async findByInvoiceNumber(invoice_number: string): Promise<Invoice | null> {
    const invoice = await db('invoices')
      .where({ invoice_number })
      .first();
    
    return invoice || null;
  }

  static async findByUserId(user_id: number): Promise<Invoice[]> {
    return await db('invoices')
      .where({ user_id })
      .orderBy('created_at', 'desc');
  }

  static async update(id: number, data: Partial<Invoice>): Promise<Invoice | null> {
    const [invoice] = await db('invoices')
      .where({ id })
      .update({
        ...data,
        updated_at: new Date()
      })
      .returning('*');
    
    return invoice || null;
  }

  static async updateStatus(id: number, status: Invoice['status']): Promise<Invoice | null> {
    const updateData: any = { status };
    
    if (status === 'paid') {
      updateData.paid_date = new Date();
    }
    
    return await this.update(id, updateData);
  }

  static async delete(id: number): Promise<boolean> {
    const deleted = await db('invoices')
      .where({ id })
      .del();
    
    return deleted > 0;
  }

  static async getOverdueInvoices(): Promise<Invoice[]> {
    return await db('invoices')
      .where('status', 'sent')
      .where('due_date', '<', new Date())
      .orderBy('due_date', 'asc');
  }

  static async getInvoicesByStatus(status: Invoice['status']): Promise<Invoice[]> {
    return await db('invoices')
      .where({ status })
      .orderBy('created_at', 'desc');
  }

  static async getTotalRevenue(): Promise<number> {
    const result = await db('invoices')
      .where('status', 'paid')
      .sum('total_amount as total')
      .first();
    
    return parseFloat(result?.total || '0');
  }

  static async getMonthlyRevenue(month: number, year: number): Promise<number> {
    const result = await db('invoices')
      .where('status', 'paid')
      .whereRaw('MONTH(paid_date) = ? AND YEAR(paid_date) = ?', [month, year])
      .sum('total_amount as total')
      .first();
    
    return parseFloat(result?.total || '0');
  }
}

