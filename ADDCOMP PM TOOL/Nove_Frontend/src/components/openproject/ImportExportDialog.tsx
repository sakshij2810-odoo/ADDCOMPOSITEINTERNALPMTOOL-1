import React, { useState, useRef, useEffect } from 'react';
import {
  Dialog, DialogTitle, DialogContent, DialogActions,
  Button, Box, Typography, Tabs, Tab, Stack,
  CircularProgress, Alert, Chip, Divider, LinearProgress,
  IconButton, Tooltip,
} from '@mui/material';
import {
  Upload as UploadIcon,
  Download as DownloadIcon,
  Close as CloseIcon,
  FileDownload as FileDownloadIcon,
  CheckCircle as CheckCircleIcon,
  Warning as WarningIcon,
} from '@mui/icons-material';
import axiosInstance from 'src/utils/axios';

interface ImportResult {
  created: {
    projects: number;
    workPackages: number;
    tasks: number;
    subTasks: number;
  };
  errors: string[];
}

interface ImportExportDialogProps {
  open: boolean;
  onClose: () => void;
  onImportSuccess?: () => void;
  defaultTab?: number;
}

const SAMPLE_TEXT = `# PROJECT
Name: AFP-XS System Delivery
Identifier: afp-xs-delivery
Description: Complete AFP-XS automated fiber placement system delivery
Status: active
Start Date: 2025-02-01
Due Date: 2025-07-31

## WORK PACKAGE
Name: Design Phase
Description: Design and engineering work
Status: On Track
Start Date: 2025-02-01
Due Date: 2025-03-31

### TASK
Name: Create Block Diagram
Type: Task
Status: New
Priority: Normal
Assignee Email:
Start Date: 2025-02-01
Due Date: 2025-02-14
Progress: 0
Description: Electrical block diagram for the system

#### SUB-TASK
Name: Electrical Schematic
Type: Task
Status: New
Priority: Normal
Assignee Email:
Start Date: 2025-02-01
Due Date: 2025-02-07
Progress: 0
Description: Draft the electrical schematic

#### SUB-TASK
Name: Review & Approval
Type: Task
Status: New
Priority: Normal
Assignee Email:
Start Date: 2025-02-08
Due Date: 2025-02-14
Progress: 0
Description:

### TASK
Name: 3D Cell Layout
Type: Task
Status: New
Priority: High
Assignee Email:
Start Date: 2025-02-14
Due Date: 2025-03-07
Progress: 0
Description: CATIA 3D model of cell layout

## WORK PACKAGE
Name: Head Manufacturing
Description: AFP-XS head assembly and manufacturing
Status: On Track
Start Date: 2025-03-01
Due Date: 2025-04-30

### TASK
Name: Head Assembly
Type: Task
Status: New
Priority: Normal
Assignee Email:
Start Date: 2025-03-24
Due Date: 2025-04-25
Progress: 0
Description: Assemble the AFP-XS head unit
`;

const CSV_HEADERS = [
  'Type', 'Name', 'Identifier', 'Description', 'Status',
  'Priority', 'Task Type', 'Assignee Email',
  'Start Date', 'Due Date', 'Progress', 'Estimated Hours',
  'Parent Project', 'Parent Work Package', 'Parent Task',
];

const SAMPLE_CSV_ROWS = [
  ['PROJECT', 'AFP-XS System Delivery', 'afp-xs-delivery', 'Complete AFP-XS automated fiber placement system', 'active', '', '', '', '2025-02-01', '2025-07-31', '', '', '', '', ''],
  ['WORK_PACKAGE', 'Design Phase', '', 'Design and engineering work', 'On Track', '', '', '', '2025-02-01', '2025-03-31', '', '', 'AFP-XS System Delivery', '', ''],
  ['TASK', 'Create Block Diagram', '', 'Electrical block diagram', 'New', 'Normal', 'Task', '', '2025-02-01', '2025-02-14', '0', '', 'AFP-XS System Delivery', 'Design Phase', ''],
  ['SUB_TASK', 'Electrical Schematic', '', 'Draft the electrical schematic', 'New', 'Normal', 'Task', '', '2025-02-01', '2025-02-07', '0', '', 'AFP-XS System Delivery', 'Design Phase', 'Create Block Diagram'],
  ['WORK_PACKAGE', 'Head Manufacturing', '', 'AFP-XS head assembly', 'On Track', '', '', '', '2025-03-01', '2025-04-30', '', '', 'AFP-XS System Delivery', '', ''],
  ['TASK', 'Head Assembly', '', 'Assemble the AFP-XS head unit', 'New', 'Normal', 'Task', '', '2025-03-24', '2025-04-25', '0', '', 'AFP-XS System Delivery', 'Head Manufacturing', ''],
];

function getLineLevel(line: string): { level: number; label: string } | null {
  const trimmed = line.trim();
  const m = trimmed.match(/^(#{1,4})\s+(.+)$/);
  if (!m) return null;
  return { level: m[1].length, label: m[2].trim() };
}

function parseFields(lines: string[]): Record<string, string> {
  const result: Record<string, string> = {};
  const fieldMap: Record<string, string> = {
    'name': 'name', 'identifier': 'identifier', 'description': 'description',
    'status': 'status', 'start_date': 'start_date', 'due_date': 'due_date',
    'type': 'type', 'priority': 'priority', 'assignee_email': 'assignee_email',
    'progress': 'progress', 'estimated_hours': 'estimated_hours',
  };
  for (const line of lines) {
    const colonIdx = line.indexOf(':');
    if (colonIdx < 0) continue;
    const rawKey = line.slice(0, colonIdx).trim().toLowerCase().replace(/\s+/g, '_');
    const value = line.slice(colonIdx + 1).trim();
    const key = fieldMap[rawKey];
    if (key) result[key] = value;
  }
  return result;
}

function parseTextFormat(content: string): any[] {
  // Strip BOM and normalize line endings
  const cleaned = content.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = cleaned.split('\n');

  // Build a flat list of sections: each section has a level (1-4), label, and field lines
  type Section = { level: number; label: string; fieldLines: string[] };
  const sections: Section[] = [];
  let currentSection: Section | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();
    const hdr = getLineLevel(line);

    if (hdr && hdr.level >= 1 && hdr.level <= 4) {
      if (currentSection) sections.push(currentSection);
      currentSection = { level: hdr.level, label: hdr.label.toUpperCase(), fieldLines: [] };
    } else if (trimmed && currentSection) {
      currentSection.fieldLines.push(trimmed);
    }
  }
  if (currentSection) sections.push(currentSection);

  console.log('[IMPORT] Parsed sections:', sections.map(s => `L${s.level}:${s.label}`));

  // Build hierarchy from flat sections
  const projects: any[] = [];
  let project: any = null;
  let wp: any = null;
  let task: any = null;

  for (const section of sections) {
    const fields = parseFields(section.fieldLines);

    if (section.level === 1) {
      project = {
        name: fields.name || '',
        identifier: fields.identifier || (fields.name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 30),
        description: fields.description || '',
        status: fields.status || 'active',
        start_date: fields.start_date || '',
        due_date: fields.due_date || '',
        workPackages: [],
      };
      projects.push(project);
      wp = null;
      task = null;
    } else if (section.level === 2) {
      if (!project) { console.warn('[IMPORT] WP found before project'); continue; }
      wp = {
        name: fields.name || '',
        description: fields.description || '',
        status: fields.status || 'On Track',
        start_date: fields.start_date || '',
        due_date: fields.due_date || '',
        tasks: [],
      };
      project.workPackages.push(wp);
      task = null;
    } else if (section.level === 3) {
      if (!wp) { console.warn('[IMPORT] Task found before work package'); continue; }
      task = {
        subject: fields.name || '',
        description: fields.description || '',
        type: fields.type || 'Task',
        status: fields.status || 'New',
        priority: fields.priority || 'Normal',
        assignee_email: fields.assignee_email || '',
        start_date: fields.start_date || '',
        due_date: fields.due_date || '',
        progress: parseInt(fields.progress || '0') || 0,
        estimated_hours: fields.estimated_hours ? parseFloat(fields.estimated_hours) : null,
        subTasks: [],
      };
      wp.tasks.push(task);
    } else if (section.level === 4) {
      if (!task) { console.warn('[IMPORT] Sub-task found before task'); continue; }
      task.subTasks.push({
        subject: fields.name || '',
        description: fields.description || '',
        type: fields.type || 'Task',
        status: fields.status || 'New',
        priority: fields.priority || 'Normal',
        assignee_email: fields.assignee_email || '',
        start_date: fields.start_date || '',
        due_date: fields.due_date || '',
        progress: parseInt(fields.progress || '0') || 0,
        estimated_hours: fields.estimated_hours ? parseFloat(fields.estimated_hours) : null,
      });
    }
  }

  console.log('[IMPORT] Result:', JSON.stringify(projects.map(p => ({
    name: p.name, wps: p.workPackages.length,
    tasks: p.workPackages.reduce((a: number, w: any) => a + w.tasks.length, 0),
  })), null, 2));

  return projects;
}

function parseCsvFormat(content: string): any[] {
  const lines = content.split('\n').filter(l => l.trim());
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const getIdx = (name: string) => headers.indexOf(name);

  const projectsMap: Record<string, any> = {};
  const wpMap: Record<string, any> = {};
  const taskMap: Record<string, any> = {};

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const type = cols[getIdx('Type')]?.trim();
    const name = cols[getIdx('Name')]?.trim();
    if (!type || !name) continue;

    const description = cols[getIdx('Description')]?.trim() || '';
    const status = cols[getIdx('Status')]?.trim() || '';
    const priority = cols[getIdx('Priority')]?.trim() || 'Normal';
    const taskType = cols[getIdx('Task Type')]?.trim() || 'Task';
    const assigneeEmail = cols[getIdx('Assignee Email')]?.trim() || '';
    const startDate = cols[getIdx('Start Date')]?.trim() || '';
    const dueDate = cols[getIdx('Due Date')]?.trim() || '';
    const progress = cols[getIdx('Progress')]?.trim() || '0';
    const estimatedHours = cols[getIdx('Estimated Hours')]?.trim() || '';
    const parentProject = cols[getIdx('Parent Project')]?.trim() || '';
    const parentWP = cols[getIdx('Parent Work Package')]?.trim() || '';
    const parentTask = cols[getIdx('Parent Task')]?.trim() || '';

    if (type === 'PROJECT') {
      const identifier = cols[getIdx('Identifier')]?.trim() || name.toLowerCase().replace(/\s+/g, '-');
      const proj: any = {
        name, identifier, description, status: status || 'active',
        start_date: startDate, due_date: dueDate, workPackages: [],
      };
      projectsMap[name] = proj;
    } else if (type === 'WORK_PACKAGE') {
      const proj = projectsMap[parentProject];
      if (!proj) continue;
      const wp: any = { name, description, status: status || 'On Track', start_date: startDate, due_date: dueDate, tasks: [] };
      proj.workPackages.push(wp);
      wpMap[`${parentProject}::${name}`] = wp;
    } else if (type === 'TASK') {
      const wp = wpMap[`${parentProject}::${parentWP}`];
      if (!wp) continue;
      const task: any = {
        subject: name, description, type: taskType, status: status || 'New',
        priority, assignee_email: assigneeEmail, start_date: startDate,
        due_date: dueDate, progress: parseInt(progress) || 0,
        estimated_hours: estimatedHours ? parseFloat(estimatedHours) : null,
        subTasks: [],
      };
      wp.tasks.push(task);
      taskMap[`${parentProject}::${parentWP}::${name}`] = task;
    } else if (type === 'SUB_TASK') {
      const task = taskMap[`${parentProject}::${parentWP}::${parentTask}`];
      if (!task) continue;
      task.subTasks.push({
        subject: name, description, type: taskType, status: status || 'New',
        priority, assignee_email: assigneeEmail, start_date: startDate,
        due_date: dueDate, progress: parseInt(progress) || 0,
        estimated_hours: estimatedHours ? parseFloat(estimatedHours) : null,
      });
    }
  }

  return Object.values(projectsMap);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') { inQuotes = !inQuotes; }
    else if (c === ',' && !inQuotes) { result.push(current); current = ''; }
    else { current += c; }
  }
  result.push(current);
  return result;
}

function toCsvString(rows: string[][]): string {
  return rows.map(row =>
    row.map(cell => {
      const s = String(cell ?? '');
      return s.includes(',') || s.includes('"') || s.includes('\n')
        ? `"${s.replace(/"/g, '""')}"` : s;
    }).join(',')
  ).join('\n');
}

function projectsToText(projects: any[]): string {
  let out = '';
  for (const p of projects) {
    out += `# PROJECT\n`;
    out += `Name: ${p.name}\n`;
    out += `Identifier: ${p.identifier}\n`;
    out += `Description: ${p.description || ''}\n`;
    out += `Status: ${p.status || 'active'}\n`;
    out += `Start Date: ${p.start_date || ''}\n`;
    out += `Due Date: ${p.due_date || ''}\n\n`;

    for (const wp of p.workPackages || []) {
      out += `## WORK PACKAGE\n`;
      out += `Name: ${wp.name}\n`;
      out += `Description: ${wp.description || ''}\n`;
      out += `Status: ${wp.status || 'On Track'}\n`;
      out += `Start Date: ${wp.start_date || ''}\n`;
      out += `Due Date: ${wp.due_date || ''}\n\n`;

      for (const task of wp.tasks || []) {
        out += `### TASK\n`;
        out += `Name: ${task.subject || task.name || ''}\n`;
        out += `Type: ${task.type || 'Task'}\n`;
        out += `Status: ${task.status || 'New'}\n`;
        out += `Priority: ${task.priority || 'Normal'}\n`;
        out += `Assignee Email: ${task.assignee_email || ''}\n`;
        out += `Start Date: ${task.start_date || ''}\n`;
        out += `Due Date: ${task.due_date || ''}\n`;
        out += `Progress: ${task.progress ?? 0}\n`;
        out += `Description: ${task.description || ''}\n\n`;

        for (const st of task.subTasks || []) {
          out += `#### SUB-TASK\n`;
          out += `Name: ${st.subject || st.name || ''}\n`;
          out += `Type: ${st.type || 'Task'}\n`;
          out += `Status: ${st.status || 'New'}\n`;
          out += `Priority: ${st.priority || 'Normal'}\n`;
          out += `Assignee Email: ${st.assignee_email || ''}\n`;
          out += `Start Date: ${st.start_date || ''}\n`;
          out += `Due Date: ${st.due_date || ''}\n`;
          out += `Progress: ${st.progress ?? 0}\n`;
          out += `Description: ${st.description || ''}\n\n`;
        }
      }
    }
  }
  return out;
}

function projectsToCsv(projects: any[]): string {
  const rows: string[][] = [CSV_HEADERS];
  for (const p of projects) {
    rows.push([
      'PROJECT', p.name, p.identifier, p.description || '', p.status || 'active',
      '', '', '', p.start_date || '', p.due_date || '', '', '',
      '', '', '',
    ]);
    for (const wp of p.workPackages || []) {
      rows.push([
        'WORK_PACKAGE', wp.name, '', wp.description || '', wp.status || 'On Track',
        '', '', '', wp.start_date || '', wp.due_date || '', '', '',
        p.name, '', '',
      ]);
      for (const task of wp.tasks || []) {
        const tName = task.subject || task.name || '';
        rows.push([
          'TASK', tName, '', task.description || '', task.status || 'New',
          task.priority || 'Normal', task.type || 'Task', task.assignee_email || '',
          task.start_date || '', task.due_date || '', String(task.progress ?? 0),
          String(task.estimated_hours || ''), p.name, wp.name, '',
        ]);
        for (const st of task.subTasks || []) {
          rows.push([
            'SUB_TASK', st.subject || st.name || '', '', st.description || '',
            st.status || 'New', st.priority || 'Normal', st.type || 'Task',
            st.assignee_email || '', st.start_date || '', st.due_date || '',
            String(st.progress ?? 0), String(st.estimated_hours || ''),
            p.name, wp.name, tName,
          ]);
        }
      }
    }
  }
  return toCsvString(rows);
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function downloadExcel(projects: any[], filename: string) {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = 'NOVE PM Tool';
  wb.created = new Date();

  const headerStyle: Partial<ExcelJS.Style> = {
    font: { bold: true, color: { argb: 'FFFFFFFF' } },
    fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1976D2' } },
    alignment: { horizontal: 'center' },
    border: {
      bottom: { style: 'thin', color: { argb: 'FFBBBBBB' } },
    },
  };

  const sheets = [
    { name: 'Projects', type: 'PROJECT', headers: ['Name', 'Identifier', 'Description', 'Status', 'Start Date', 'Due Date'] },
    { name: 'Work Packages', type: 'WORK_PACKAGE', headers: ['Name', 'Description', 'Status', 'Start Date', 'Due Date', 'Project'] },
    { name: 'Tasks', type: 'TASK', headers: ['Name', 'Description', 'Type', 'Status', 'Priority', 'Assignee Email', 'Start Date', 'Due Date', 'Progress', 'Estimated Hours', 'Project', 'Work Package'] },
    { name: 'Sub-Tasks', type: 'SUB_TASK', headers: ['Name', 'Description', 'Type', 'Status', 'Priority', 'Assignee Email', 'Start Date', 'Due Date', 'Progress', 'Estimated Hours', 'Project', 'Work Package', 'Parent Task'] },
  ];

  for (const sheetDef of sheets) {
    const ws = wb.addWorksheet(sheetDef.name);
    ws.columns = sheetDef.headers.map((h, i) => ({
      header: h, key: `col${i}`, width: Math.max(h.length + 4, 18),
    }));
    ws.getRow(1).eachCell(cell => { Object.assign(cell, headerStyle); });

    for (const p of projects) {
      if (sheetDef.type === 'PROJECT') {
        ws.addRow([p.name, p.identifier, p.description || '', p.status || 'active', p.start_date || '', p.due_date || '']);
      }
      for (const wp of p.workPackages || []) {
        if (sheetDef.type === 'WORK_PACKAGE') {
          ws.addRow([wp.name, wp.description || '', wp.status || 'On Track', wp.start_date || '', wp.due_date || '', p.name]);
        }
        for (const task of wp.tasks || []) {
          const tName = task.subject || task.name || '';
          if (sheetDef.type === 'TASK') {
            ws.addRow([tName, task.description || '', task.type || 'Task', task.status || 'New', task.priority || 'Normal', task.assignee_email || '', task.start_date || '', task.due_date || '', task.progress ?? 0, task.estimated_hours || '', p.name, wp.name]);
          }
          for (const st of task.subTasks || []) {
            if (sheetDef.type === 'SUB_TASK') {
              ws.addRow([st.subject || st.name || '', st.description || '', st.type || 'Task', st.status || 'New', st.priority || 'Normal', st.assignee_email || '', st.start_date || '', st.due_date || '', st.progress ?? 0, st.estimated_hours || '', p.name, wp.name, tName]);
            }
          }
        }
      }
    }

    ws.eachRow((row, rowNum) => {
      if (rowNum > 1) {
        row.eachCell(cell => {
          cell.border = { bottom: { style: 'hair', color: { argb: 'FFEEEEEE' } } };
        });
      }
    });
  }

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

async function parseExcelFile(file: File): Promise<any[]> {
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  const buffer = await file.arrayBuffer();
  await wb.xlsx.load(buffer);

  const projectsMap: Record<string, any> = {};
  const wpMap: Record<string, any> = {};
  const taskMap: Record<string, any> = {};

  const getSheet = (name: string) => wb.getWorksheet(name);

  const projectSheet = getSheet('Projects');
  if (projectSheet) {
    const headers = (projectSheet.getRow(1).values as string[]).slice(1);
    projectSheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const vals = (row.values as any[]).slice(1);
      const name = String(vals[headers.indexOf('Name')] ?? '').trim();
      if (!name) return;
      const identifier = String(vals[headers.indexOf('Identifier')] ?? name.toLowerCase().replace(/\s+/g, '-')).trim();
      projectsMap[name] = {
        name, identifier,
        description: String(vals[headers.indexOf('Description')] ?? '').trim(),
        status: String(vals[headers.indexOf('Status')] ?? 'active').trim(),
        start_date: formatExcelDate(vals[headers.indexOf('Start Date')]),
        due_date: formatExcelDate(vals[headers.indexOf('Due Date')]),
        workPackages: [],
      };
    });
  }

  const wpSheet = getSheet('Work Packages');
  if (wpSheet) {
    const headers = (wpSheet.getRow(1).values as string[]).slice(1);
    wpSheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const vals = (row.values as any[]).slice(1);
      const name = String(vals[headers.indexOf('Name')] ?? '').trim();
      const projectName = String(vals[headers.indexOf('Project')] ?? '').trim();
      if (!name || !projectsMap[projectName]) return;
      const wp: any = {
        name,
        description: String(vals[headers.indexOf('Description')] ?? '').trim(),
        status: String(vals[headers.indexOf('Status')] ?? 'On Track').trim(),
        start_date: formatExcelDate(vals[headers.indexOf('Start Date')]),
        due_date: formatExcelDate(vals[headers.indexOf('Due Date')]),
        tasks: [],
      };
      projectsMap[projectName].workPackages.push(wp);
      wpMap[`${projectName}::${name}`] = wp;
    });
  }

  const taskSheet = getSheet('Tasks');
  if (taskSheet) {
    const headers = (taskSheet.getRow(1).values as string[]).slice(1);
    taskSheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const vals = (row.values as any[]).slice(1);
      const name = String(vals[headers.indexOf('Name')] ?? '').trim();
      const projectName = String(vals[headers.indexOf('Project')] ?? '').trim();
      const wpName = String(vals[headers.indexOf('Work Package')] ?? '').trim();
      const wp = wpMap[`${projectName}::${wpName}`];
      if (!name || !wp) return;
      const task: any = {
        subject: name,
        description: String(vals[headers.indexOf('Description')] ?? '').trim(),
        type: String(vals[headers.indexOf('Type')] ?? 'Task').trim(),
        status: String(vals[headers.indexOf('Status')] ?? 'New').trim(),
        priority: String(vals[headers.indexOf('Priority')] ?? 'Normal').trim(),
        assignee_email: String(vals[headers.indexOf('Assignee Email')] ?? '').trim(),
        start_date: formatExcelDate(vals[headers.indexOf('Start Date')]),
        due_date: formatExcelDate(vals[headers.indexOf('Due Date')]),
        progress: Number(vals[headers.indexOf('Progress')] ?? 0),
        estimated_hours: vals[headers.indexOf('Estimated Hours')] ? Number(vals[headers.indexOf('Estimated Hours')]) : null,
        subTasks: [],
      };
      wp.tasks.push(task);
      taskMap[`${projectName}::${wpName}::${name}`] = task;
    });
  }

  const stSheet = getSheet('Sub-Tasks');
  if (stSheet) {
    const headers = (stSheet.getRow(1).values as string[]).slice(1);
    stSheet.eachRow((row, rowNum) => {
      if (rowNum === 1) return;
      const vals = (row.values as any[]).slice(1);
      const name = String(vals[headers.indexOf('Name')] ?? '').trim();
      const projectName = String(vals[headers.indexOf('Project')] ?? '').trim();
      const wpName = String(vals[headers.indexOf('Work Package')] ?? '').trim();
      const parentTask = String(vals[headers.indexOf('Parent Task')] ?? '').trim();
      const task = taskMap[`${projectName}::${wpName}::${parentTask}`];
      if (!name || !task) return;
      task.subTasks.push({
        subject: name,
        description: String(vals[headers.indexOf('Description')] ?? '').trim(),
        type: String(vals[headers.indexOf('Type')] ?? 'Task').trim(),
        status: String(vals[headers.indexOf('Status')] ?? 'New').trim(),
        priority: String(vals[headers.indexOf('Priority')] ?? 'Normal').trim(),
        assignee_email: String(vals[headers.indexOf('Assignee Email')] ?? '').trim(),
        start_date: formatExcelDate(vals[headers.indexOf('Start Date')]),
        due_date: formatExcelDate(vals[headers.indexOf('Due Date')]),
        progress: Number(vals[headers.indexOf('Progress')] ?? 0),
        estimated_hours: vals[headers.indexOf('Estimated Hours')] ? Number(vals[headers.indexOf('Estimated Hours')]) : null,
      });
    });
  }

  return Object.values(projectsMap);
}

function projectMap(map: Record<string, any>, name: string): any {
  return map[name];
}

function formatExcelDate(val: any): string {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString().split('T')[0];
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}/.test(val)) return val.split('T')[0];
  return String(val);
}

export const ImportExportDialog: React.FC<ImportExportDialogProps> = ({
  open, onClose, onImportSuccess, defaultTab = 0,
}) => {
  const [tab, setTab] = useState(defaultTab);
  useEffect(() => { setTab(defaultTab); }, [defaultTab]);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (file: File) => {
    setImportResult(null);
    setImportError(null);
    setImporting(true);

    try {
      let projects: any[] = [];
      const ext = file.name.split('.').pop()?.toLowerCase();

      if (ext === 'txt') {
        const content = await file.text();
        projects = parseTextFormat(content);
      } else if (ext === 'csv') {
        const content = await file.text();
        projects = parseCsvFormat(content);
      } else if (ext === 'xlsx' || ext === 'xls') {
        projects = await parseExcelFile(file);
      } else {
        throw new Error('Unsupported file type. Please use .txt, .csv, or .xlsx');
      }

      if (projects.length === 0) {
        throw new Error('No projects found in the file. Please check the format and try again.');
      }

      const response = await axiosInstance.post('/api/v1/openproject/import', { projects });
      if (response.data?.success) {
        setImportResult(response.data.data);
        onImportSuccess?.();
      } else {
        throw new Error(response.data?.error?.message || 'Import failed');
      }
    } catch (err: any) {
      setImportError(err?.response?.data?.error?.message || err.message || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFileUpload(file);
  };

  const handleExport = async (format: 'txt' | 'csv' | 'xlsx') => {
    setExporting(true);
    try {
      const response = await axiosInstance.get('/api/v1/openproject/export');
      const projects = response.data?.data?.projects || [];
      const ts = new Date().toISOString().split('T')[0];

      if (format === 'txt') {
        downloadFile(projectsToText(projects), `projects-${ts}.txt`, 'text/plain');
      } else if (format === 'csv') {
        downloadFile(projectsToCsv(projects), `projects-${ts}.csv`, 'text/csv');
      } else if (format === 'xlsx') {
        await downloadExcel(projects, `projects-${ts}.xlsx`);
      }
    } catch (err: any) {
      setImportError('Export failed: ' + (err.message || 'Unknown error'));
    } finally {
      setExporting(false);
    }
  };

  const handleDownloadSample = async (format: 'txt' | 'csv' | 'xlsx') => {
    if (format === 'txt') {
      downloadFile(SAMPLE_TEXT, 'sample-project.txt', 'text/plain');
    } else if (format === 'csv') {
      downloadFile(toCsvString([CSV_HEADERS, ...SAMPLE_CSV_ROWS]), 'sample-project.csv', 'text/csv');
    } else if (format === 'xlsx') {
      const sampleProjects = parseCsvFormat(toCsvString([CSV_HEADERS, ...SAMPLE_CSV_ROWS]));
      await downloadExcel(sampleProjects, 'sample-project.xlsx');
    }
  };

  const handleClose = () => {
    setImportResult(null);
    setImportError(null);
    onClose();
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="h6">Import / Export Projects</Typography>
          <IconButton onClick={handleClose} size="small"><CloseIcon /></IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ p: 0 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: 1, borderColor: 'divider', px: 2 }}>
          <Tab label="Import" icon={<UploadIcon sx={{ fontSize: 18 }} />} iconPosition="start" />
          <Tab label="Export" icon={<DownloadIcon sx={{ fontSize: 18 }} />} iconPosition="start" />
        </Tabs>

        <Box sx={{ p: 3 }}>
          {tab === 0 && (
            <Stack spacing={3}>
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Upload a file to automatically create projects, work packages, tasks, and sub-tasks.
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Supported formats: .txt, .csv, .xlsx
                </Typography>
              </Box>

              <Box
                onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                sx={{
                  border: '2px dashed',
                  borderColor: dragOver ? 'primary.main' : 'divider',
                  borderRadius: 2,
                  p: 4,
                  textAlign: 'center',
                  cursor: 'pointer',
                  bgcolor: dragOver ? 'action.hover' : 'background.default',
                  transition: 'all 0.2s',
                  '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' },
                }}
              >
                <UploadIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
                <Typography variant="body2" fontWeight={500}>
                  Click to upload or drag & drop
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  .txt · .csv · .xlsx
                </Typography>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.csv,.xlsx,.xls"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
              </Box>

              {importing && (
                <Box>
                  <Typography variant="caption" color="text.secondary" gutterBottom>Importing...</Typography>
                  <LinearProgress />
                </Box>
              )}

              {importResult && (
                <Alert icon={<CheckCircleIcon />} severity="success">
                  <Typography variant="subtitle2" gutterBottom>Import successful!</Typography>
                  <Stack direction="row" spacing={1} flexWrap="wrap">
                    <Chip size="small" label={`${importResult.created.projects} Projects`} color="primary" />
                    <Chip size="small" label={`${importResult.created.workPackages} Work Packages`} color="secondary" />
                    <Chip size="small" label={`${importResult.created.tasks} Tasks`} color="success" />
                    <Chip size="small" label={`${importResult.created.subTasks} Sub-Tasks`} color="info" />
                  </Stack>
                  {importResult.errors.length > 0 && (
                    <Box sx={{ mt: 1 }}>
                      <Typography variant="caption" color="warning.main">
                        {importResult.errors.length} warning(s) — some items may have been skipped
                      </Typography>
                    </Box>
                  )}
                </Alert>
              )}

              {importError && (
                <Alert severity="error" icon={<WarningIcon />}>
                  {importError}
                </Alert>
              )}

              <Divider />

              <Box>
                <Typography variant="subtitle2" gutterBottom>Download sample files</Typography>
                <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1.5 }}>
                  Fill in the sample file and re-upload to import your project data.
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button size="small" variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleDownloadSample('txt')}>
                    Sample .txt
                  </Button>
                  <Button size="small" variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleDownloadSample('csv')}>
                    Sample .csv
                  </Button>
                  <Button size="small" variant="outlined" startIcon={<FileDownloadIcon />} onClick={() => handleDownloadSample('xlsx')}>
                    Sample .xlsx
                  </Button>
                </Stack>
              </Box>

              <Box sx={{ bgcolor: 'action.hover', borderRadius: 1, p: 2 }}>
                <Typography variant="caption" color="text.secondary" component="div">
                  <strong>Text format guide:</strong><br />
                  <code style={{ fontSize: 11 }}># PROJECT</code> → Project header<br />
                  <code style={{ fontSize: 11 }}>## WORK PACKAGE</code> → Work package under the project above<br />
                  <code style={{ fontSize: 11 }}>### TASK</code> → Task under the work package above<br />
                  <code style={{ fontSize: 11 }}>#### SUB-TASK</code> → Sub-task under the task above<br />
                  Use <code style={{ fontSize: 11 }}>Key: Value</code> pairs for fields.
                </Typography>
              </Box>
            </Stack>
          )}

          {tab === 1 && (
            <Stack spacing={3}>
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Export all active projects with their full hierarchy.
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Downloads projects, work packages, tasks, and sub-tasks.
                </Typography>
              </Box>

              {exporting && <LinearProgress />}

              {importError && (
                <Alert severity="error">{importError}</Alert>
              )}

              <Stack spacing={2}>
                <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="subtitle2">Text File (.txt)</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Human-readable format, easy to edit
                      </Typography>
                    </Box>
                    <Button variant="contained" size="small" startIcon={<DownloadIcon />} onClick={() => handleExport('txt')} disabled={exporting}>
                      Download
                    </Button>
                  </Stack>
                </Box>

                <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="subtitle2">CSV File (.csv)</Typography>
                      <Typography variant="caption" color="text.secondary">
                        Spreadsheet-compatible flat table
                      </Typography>
                    </Box>
                    <Button variant="contained" size="small" startIcon={<DownloadIcon />} onClick={() => handleExport('csv')} disabled={exporting}>
                      Download
                    </Button>
                  </Stack>
                </Box>

                <Box sx={{ p: 2, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center">
                    <Box>
                      <Typography variant="subtitle2">Excel File (.xlsx)</Typography>
                      <Typography variant="caption" color="text.secondary">
                        4 separate sheets: Projects, Work Packages, Tasks, Sub-Tasks
                      </Typography>
                    </Box>
                    <Button variant="contained" size="small" startIcon={<DownloadIcon />} onClick={() => handleExport('xlsx')} disabled={exporting}>
                      Download
                    </Button>
                  </Stack>
                </Box>
              </Stack>
            </Stack>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={handleClose}>Close</Button>
      </DialogActions>
    </Dialog>
  );
};

export default ImportExportDialog;
