import { pgTable, uuid, varchar, boolean, timestamp, text, integer, decimal, time, date, check, uniqueIndex } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { sql } from 'drizzle-orm';

// ==================
// COMPANIES TABLE
// ==================
export const companies = pgTable('companies', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  domain: varchar('domain', { length: 100 }).unique(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const companiesRelations = relations(companies, ({ many }) => ({
  users: many(users),
  projects: many(projects),
  workplaces: many(workplaces),
  timeEntries: many(timeEntries),
  workingHourRules: many(workingHourRules),
  auditLogs: many(auditLogs),
}));

// ==================
// USERS TABLE
// ==================
export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  employeeCode: varchar('employee_code', { length: 20 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  role: varchar('role', { length: 50 }).notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  companyEmployeeCodeIdx: uniqueIndex('uq_users_company_employee_code').on(table.companyId, table.employeeCode),
  companyEmailIdx: uniqueIndex('uq_users_company_email').on(table.companyId, table.email),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, {
    fields: [users.companyId],
    references: [companies.id],
  }),
  timeEntries: many(timeEntries),
  auditLogs: many(auditLogs),
}));

// ==================
// PROJECTS TABLE
// ==================
export const projects = pgTable('projects', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  projectCode: varchar('project_code', { length: 20 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  companyProjectCodeIdx: uniqueIndex('uq_projects_company_code').on(table.companyId, table.projectCode),
  companyNameIdx: uniqueIndex('uq_projects_company_name').on(table.companyId, table.name),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
  company: one(companies, {
    fields: [projects.companyId],
    references: [companies.id],
  }),
  timeEntries: many(timeEntries),
}));

// ==================
// WORKPLACES TABLE
// ==================
export const workplaces = pgTable('workplaces', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  workplaceCode: varchar('workplace_code', { length: 20 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  address: text('address'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  companyWorkplaceCodeIdx: uniqueIndex('uq_workplaces_company_code').on(table.companyId, table.workplaceCode),
  companyNameIdx: uniqueIndex('uq_workplaces_company_name').on(table.companyId, table.name),
}));

export const workplacesRelations = relations(workplaces, ({ one, many }) => ({
  company: one(companies, {
    fields: [workplaces.companyId],
    references: [companies.id],
  }),
  timeEntries: many(timeEntries),
}));

// ==================
// TIME ENTRIES TABLE
// ==================
export const timeEntries = pgTable('time_entries', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  employeeId: uuid('employee_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  projectId: uuid('project_id').notNull().references(() => projects.id, { onDelete: 'restrict' }),
  workplaceId: uuid('workplace_id').notNull().references(() => workplaces.id, { onDelete: 'restrict' }),
  entryDate: date('entry_date').notNull(),
  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),
  durationMinutes: integer('duration_minutes').notNull(),
  status: varchar('status', { length: 20 }).notNull().default('PENDING'),
  isLocked: boolean('is_locked').notNull().default(false),
  isSplitEntry: boolean('is_split_entry').notNull().default(false),
  originalEntryId: uuid('original_entry_id').references(() => timeEntries.id, { onDelete: 'set null' }),
  notes: text('notes'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
});

export const timeEntriesRelations = relations(timeEntries, ({ one }) => ({
  company: one(companies, {
    fields: [timeEntries.companyId],
    references: [companies.id],
  }),
  employee: one(users, {
    fields: [timeEntries.employeeId],
    references: [users.id],
  }),
  project: one(projects, {
    fields: [timeEntries.projectId],
    references: [projects.id],
  }),
  workplace: one(workplaces, {
    fields: [timeEntries.workplaceId],
    references: [workplaces.id],
  }),
  originalEntry: one(timeEntries, {
    fields: [timeEntries.originalEntryId],
    references: [timeEntries.id],
  }),
}));

// ==================
// WORKING HOUR RULES TABLE
// ==================
export const workingHourRules = pgTable('working_hour_rules', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  hourType: varchar('hour_type', { length: 20 }).notNull(),
  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),
  multiplier: decimal('multiplier', { precision: 3, scale: 2 }).notNull().default('1.00'),
  createdAt: timestamp('created_at').notNull().defaultNow(),
  updatedAt: timestamp('updated_at').notNull().defaultNow(),
}, (table) => ({
  uniqueRuleIdx: uniqueIndex('uq_working_hour_rules').on(
    table.companyId,
    table.hourType,
    table.startTime,
    table.endTime
  ),
}));

export const workingHourRulesRelations = relations(workingHourRules, ({ one }) => ({
  company: one(companies, {
    fields: [workingHourRules.companyId],
    references: [companies.id],
  }),
}));

// ==================
// AUDIT LOGS TABLE
// ==================
export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  companyId: uuid('company_id').notNull().references(() => companies.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').references(() => users.id, { onDelete: 'set null' }),
  entityType: varchar('entity_type', { length: 50 }).notNull(),
  entityId: uuid('entity_id').notNull(),
  action: varchar('action', { length: 20 }).notNull(),
  oldValues: text('old_values'), // JSONB stored as text
  newValues: text('new_values'), // JSONB stored as text
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

export const auditLogsRelations = relations(auditLogs, ({ one }) => ({
  company: one(companies, {
    fields: [auditLogs.companyId],
    references: [companies.id],
  }),
  user: one(users, {
    fields: [auditLogs.userId],
    references: [users.id],
  }),
}));

// ==================
// TYPE EXPORTS
// ==================
export type Company = typeof companies.$inferSelect;
export type InsertCompany = typeof companies.$inferInsert;

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export type Project = typeof projects.$inferSelect;
export type InsertProject = typeof projects.$inferInsert;

export type Workplace = typeof workplaces.$inferSelect;
export type InsertWorkplace = typeof workplaces.$inferInsert;

export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertTimeEntry = typeof timeEntries.$inferInsert;

export type WorkingHourRule = typeof workingHourRules.$inferSelect;
export type InsertWorkingHourRule = typeof workingHourRules.$inferInsert;

export type AuditLog = typeof auditLogs.$inferSelect;
export type InsertAuditLog = typeof auditLogs.$inferInsert;
