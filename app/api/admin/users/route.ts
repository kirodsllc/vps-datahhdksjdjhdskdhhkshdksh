import { NextRequest, NextResponse } from 'next/server';
import db from '@/config/database';
import { hashPassword, generateApiKey } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const users = await db('users')
      .select('id', 'email', 'first_name', 'last_name', 'company', 'role', 'status', 'balance', 'created_at', 'last_login_at')
      .orderBy('created_at', 'desc');

    return NextResponse.json({
      success: true,
      data: {
        users: users.map(user => ({
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          company: user.company,
          role: user.role,
          status: user.status,
          balance: parseFloat(user.balance),
          createdAt: user.created_at,
          lastLoginAt: user.last_login_at
        }))
      }
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to fetch users'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { firstName, lastName, email, company, role = 'user', plan } = body;

    // Validate required fields
    if (!firstName || !lastName || !email) {
      return NextResponse.json({
        success: false,
        error: 'First name, last name, and email are required'
      }, { status: 400 });
    }

    // Check if user already exists
    const existingUser = await db('users')
      .where('email', email)
      .first();

    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: 'User with this email already exists'
      }, { status: 409 });
    }

    // Generate a temporary password (user should change it on first login)
    const tempPassword = Math.random().toString(36).slice(-8);
    const hashedPassword = await hashPassword(tempPassword);
    const apiKey = generateApiKey();

    // Create user
    const [userId] = await db('users').insert({
      email,
      password: hashedPassword,
      first_name: firstName,
      last_name: lastName,
      company: company || null,
      role,
      status: 'active',
      balance: '0.00',
      api_key: apiKey,
      created_at: new Date(),
      updated_at: new Date()
    });

    // Get the created user
    const newUser = await db('users')
      .select('id', 'email', 'first_name', 'last_name', 'company', 'role', 'status', 'balance', 'created_at')
      .where('id', userId)
      .first();

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: newUser.id,
          email: newUser.email,
          firstName: newUser.first_name,
          lastName: newUser.last_name,
          company: newUser.company,
          role: newUser.role,
          status: newUser.status,
          balance: parseFloat(newUser.balance),
          createdAt: newUser.created_at,
          tempPassword // Include temp password in response for admin
        }
      },
      message: `User created successfully. Temporary password: ${tempPassword}`
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to create user'
    }, { status: 500 });
  }
}