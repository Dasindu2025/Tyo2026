import { generateCode, validateCodeFormat, codeExists, getNextCode, parseCode } from '../services/code-generator.service';

/**
 * Test suite for auto-code generation
 * Run with: npm test
 */

describe('Code Generator Service', () => {
  const testCompanyId = '11111111-1111-1111-1111-111111111111';
  
  describe('generateCode', () => {
    test('should generate employee code in correct format', async () => {
      const code = await generateCode('employee', testCompanyId);
      expect(code).toMatch(/^EMP\d{3,}$/);
    });
    
    test('should generate project code in correct format', async () => {
      const code = await generateCode('project', testCompanyId);
      expect(code).toMatch(/^PRO\d{3,}$/);
    });
    
    test('should generate workplace code in correct format', async () => {
      const code = await generateCode('workplace', testCompanyId);
      expect(code).toMatch(/^LOC\d{3,}$/);
    });
    
    test('should generate sequential codes', async () => {
      const code1 = await generateCode('employee', testCompanyId);
      const code2 = await generateCode('employee', testCompanyId);
      
      const num1 = parseInt(code1.substring(3), 10);
      const num2 = parseInt(code2.substring(3), 10);
      
      expect(num2).toBe(num1 + 1);
    });
  });
  
  describe('validateCodeFormat', () => {
    test('should validate correct employee codes', () => {
      expect(validateCodeFormat('EMP001', 'employee')).toBe(true);
      expect(validateCodeFormat('EMP999', 'employee')).toBe(true);
      expect(validateCodeFormat('EMP0001', 'employee')).toBe(true);
    });
    
    test('should reject invalid employee codes', () => {
      expect(validateCodeFormat('EMP', 'employee')).toBe(false);
      expect(validateCodeFormat('EMP12', 'employee')).toBe(false);
      expect(validateCodeFormat('PRO001', 'employee')).toBe(false);
      expect(validateCodeFormat('emp001', 'employee')).toBe(false);
    });
    
    test('should validate correct project codes', () => {
      expect(validateCodeFormat('PRO001', 'project')).toBe(true);
      expect(validateCodeFormat('PRO100', 'project')).toBe(true);
    });
    
    test('should validate correct workplace codes', () => {
      expect(validateCodeFormat('LOC001', 'workplace')).toBe(true);
      expect(validateCodeFormat('LOC050', 'workplace')).toBe(true);
    });
  });
  
  describe('parseCode', () => {
    test('should parse valid codes', () => {
      expect(parseCode('EMP001')).toEqual({ prefix: 'EMP', number: 1 });
      expect(parseCode('PRO123')).toEqual({ prefix: 'PRO', number: 123 });
      expect(parseCode('LOC999')).toEqual({ prefix: 'LOC', number: 999 });
    });
    
    test('should return null for invalid codes', () => {
      expect(parseCode('INVALID')).toBeNull();
      expect(parseCode('123')).toBeNull();
      expect(parseCode('EMP')).toBeNull();
    });
  });
  
  describe('codeExists', () => {
    test('should return true for existing codes', async () => {
      // Assuming EMP001 exists in seed data for testCompanyId
      const exists = await codeExists('employee', 'EMP001', testCompanyId);
      expect(exists).toBe(true);
    });
    
    test('should return false for non-existing codes', async () => {
      const exists = await codeExists('employee', 'EMP999', testCompanyId);
      expect(exists).toBe(false);
    });
  });
  
  describe('Concurrency Safety', () => {
    test('should handle concurrent code generation without duplicates', async () => {
      const promises = Array(10).fill(null).map(() => 
        generateCode('employee', testCompanyId)
      );
      
      const codes = await Promise.all(promises);
      const uniqueCodes = new Set(codes);
      
      // All codes should be unique
      expect(uniqueCodes.size).toBe(codes.length);
    });
    
    test('should maintain sequential numbering under concurrent load', async () => {
      const promises = Array(5).fill(null).map(() => 
        generateCode('project', testCompanyId)
      );
      
      const codes = await Promise.all(promises);
      const numbers = codes.map(code => 
        parseInt(code.substring(3), 10)
      ).sort();
      
      // Should be sequential (allowing for existing data)
      for (let i = 1; i < numbers.length; i++) {
        expect(numbers[i]).toBeGreaterThan(numbers[i - 1]);
      }
    });
  });
  
  describe('Multi-tenant Isolation', () => {
    const company1 = '11111111-1111-1111-1111-111111111111';
    const company2 = '22222222-2222-2222-2222-222222222222';
    
    test('should allow same code numbers in different companies', async () => {
      // Both companies can have EMP001, EMP002, etc.
      const code1 = await getNextCode('employee', company1);
      const code2 = await getNextCode('employee', company2);
      
      // Codes can have same format but are isolated by company
      expect(code1).toMatch(/^EMP\d{3,}$/);
      expect(code2).toMatch(/^EMP\d{3,}$/);
    });
    
    test('should not allow duplicate codes within same company', async () => {
      const code1 = await generateCode('employee', company1);
      const exists = await codeExists('employee', code1, company1);
      
      expect(exists).toBe(true);
    });
    
    test('should allow same code number in different companies', async () => {
      // EMP001 can exist in both TechCorp and BuildCo
      const exists1 = await codeExists('employee', 'EMP001', company1);
      const exists2 = await codeExists('employee', 'EMP001', company2);
      
      // Both should exist (from seed data)
      expect(exists1).toBe(true);
      expect(exists2).toBe(true);
    });
  });
});

/**
 * Integration test for database triggers
 */
describe('Database Trigger Integration', () => {
  test('should auto-generate employee code on user creation', async () => {
    // This tests the database trigger
    // When creating a user without employee_code, it should be auto-generated
    
    const { userService } = await import('../services/user.service');
    
    const user = await userService.createUser({
      companyId: '11111111-1111-1111-1111-111111111111',
      email: 'test-trigger@example.com',
      password: 'TestPass123!',
      firstName: 'Trigger',
      lastName: 'Test',
      role: 'EMPLOYEE',
      isActive: true,
    });
    
    expect(user.employeeCode).toMatch(/^EMP\d{3,}$/);
    expect(user.employeeCode).not.toBeNull();
  });
});

export {};
