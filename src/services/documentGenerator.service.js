const puppeteer = require('puppeteer');
const handlebars = require('handlebars');
const HTMLtoDOCX = require('html-to-docx');
const path = require('path');
const fs = require('fs');
const ExcelJS = require('exceljs');
const bwipjs = require('bwip-js');

const logoPath = path.join(__dirname, '../assets/ElectroTechSolutionLogo.jpeg');
let logoBase64 = '';
if (fs.existsSync(logoPath)) {
  const logoBuffer = fs.readFileSync(logoPath);
  logoBase64 = `data:image/jpeg;base64,${logoBuffer.toString('base64')}`;
}

// Helpers for handlebars
handlebars.registerHelper('formatDate', function(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-GB'); // DD/MM/YYYY
});

handlebars.registerHelper('increment', function(index) {
  return index + 1;
});

handlebars.registerHelper('formatCurrency', function(value, currency) {
  if (value === undefined || value === null) return '0.00';
  const locale = currency === 'USD' ? 'en-US' : 'en-IN';
  return Number(value).toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
});

handlebars.registerHelper('eq', function(a, b) {
  return a === b;
});

const getTemplateHtml = () => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>{{document_title}} - {{bill_no}}</title>
  <style>
    body {
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      margin: 0;
      padding: 0;
      color: #333;
      font-size: 13px;
      line-height: 1.5;
      padding-bottom: 100px;
    }
    .header-logo {
      display: flex;
      align-items: center;
      margin-bottom: 25px;
    }
    .header-logo img {
      max-height: 75px;
      width: auto;
    }
    .title {
      text-align: center;
      font-size: 16px;
      font-weight: 600;
      letter-spacing: 0.5px;
      text-transform: uppercase;
      color: #2c3e50;
      margin-bottom: 20px;
    }
    .info-section {
      display: flex;
      justify-content: space-between;
      margin-bottom: 25px;
      line-height: 1.6;
    }
    .info-left, .info-right {
      width: 48%;
    }
    .info-right {
      text-align: left;
    }
    .info-right strong {
      display: inline-block;
      width: 120px;
      color: #2c3e50;
    }
    .info-left strong {
      color: #2c3e50;
    }
    .subject {
      font-weight: 700;
      color: #2c3e50;
      margin-bottom: 15px;
      font-size: 14px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }
    th, td {
      border: 1px solid #e2e8f0;
      padding: 8px 12px;
      text-align: center;
    }
    th {
      background-color: #2c3e50;
      color: #ffffff;
      font-weight: 600;
      text-transform: uppercase;
      font-size: 12px;
      letter-spacing: 0.5px;
    }
    .desc-col {
      text-align: left;
      width: 45%;
    }
    .grand-total-row {
      background-color: #f8fafc;
      font-weight: bold;
      color: #2c3e50;
    }
    .amount-words {
      font-weight: 600;
      color: #2c3e50;
      margin-bottom: 15px;
    }
    .signature-section {
      display: flex;
      justify-content: space-between;
      margin-top: 70px;
    }
    .signature-box {
      width: 40%;
    }
    .client-sig {
      margin-top: 60px;
      font-weight: bold;
    }
    .company-sig {
      padding: 10px;
      min-height: 120px;
    }
    .company-sig-header {
      font-weight: bold;
      text-decoration: underline;
      margin-bottom: 30px;
    }
    .company-sig-footer {
      line-height: 1.4;
    }
    .terms-section {
      margin-top: 25px;
      margin-bottom: 15px;
      background-color: #f8fafc;
      padding: 15px 20px;
      border-radius: 4px;
      border: 1px solid #e2e8f0;
    }
    .terms-title {
      font-weight: 700;
      color: #2c3e50;
      text-transform: uppercase;
      margin-bottom: 12px;
      font-size: 14px;
      letter-spacing: 0.5px;
    }
    .terms-section ol {
      margin: 0;
      padding-left: 20px;
      color: #444;
    }
    .terms-section li {
      margin-bottom: 6px;
      line-height: 1.6;
    }
    .signature-section-proposal {
      margin-top: 10px;
    }
    .company-sig-header-proposal {
      font-weight: 700;
      color: #2c3e50;
      margin-bottom: 10px;
    }
    .company-sig-footer-proposal {
      line-height: 1.5;
      color: #333;
    }
    .footer {
      position: fixed;
      bottom: 0;
      left: 0;
      right: 0;
      text-align: center;
      border-top: 2px solid #2980b9;
      padding: 8px 30px;
      background-color: #fdfdfd;
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
    }
    .footer-title {
      color: #2c3e50;
      font-weight: 800;
      font-size: 12px;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 3px;
    }
    .footer-text {
      font-size: 9px;
      line-height: 1.35;
      color: #555;
    }
    .footer-text strong {
      color: #2c3e50;
    }
    .footer-contact {
      margin-top: 4px;
      padding-top: 4px;
      border-top: 1px dashed #ddd;
      font-size: 8.5px;
    }
    .footer-contact strong {
      color: #2980b9;
    }
  </style>
</head>
<body>
  <div class="header-logo">
    {{#if logoBase64}}
    <img src="{{logoBase64}}" alt="ElectroTech Solution" />
    {{else}}
    <h2>ElectroTech Solution</h2>
    {{/if}}
  </div>

  <div class="title">{{document_title}}</div>

  {{#if (eq type 'proposal')}}
  <div class="info-section">
    <div class="info-left">
      To<br>
      {{client_name}}<br>
      <strong>Delivery Address</strong><br>
      {{delivery_address}}
    </div>
    <div class="info-right">
      <strong>Date:</strong> {{formatDate date}}<br>
      <strong>Ref:</strong> {{bill_no}}<br>
      <strong>Generated by:</strong> {{generated_by}}
      {{#if barcodeBase64}}
      <br><img src="{{barcodeBase64}}" alt="Barcode" style="margin-top: 10px; max-width: 150px; max-height: 40px;" />
      {{/if}}
    </div>
  </div>
  {{else}}
  <div class="info-section">
    <div class="info-left">
      <strong>SHIPMENT INFORMATION</strong><br>
      <strong>Distributor ID:</strong> {{distributor_id}}<br>
      <strong>Buyer Name:</strong> {{client_name}}<br>
      <strong>Buyer Address:</strong> {{delivery_address}}<br>
      <strong>Receiving Person:</strong> {{receiving_person}}
    </div>
    <div class="info-right">
      <strong>PO No:</strong> {{po_no}}<br>
      <strong>Invoice No:</strong> {{invoice_no}}<br>
      <strong>Delivery Date:</strong> {{formatDate date}}<br>
      <strong>Document Ref No:</strong> {{bill_no}}<br>
      <strong>Generated by:</strong> {{generated_by}}
      {{#if barcodeBase64}}
      <br><img src="{{barcodeBase64}}" alt="Barcode" style="margin-top: 10px; max-width: 150px; max-height: 40px;" />
      {{/if}}
    </div>
  </div>
  {{/if}}

  <div class="subject">
    Subject: {{subject}}
  </div>

  <table>
    <thead>
      <tr>
        <th>SL</th>
        <th class="desc-col">Description</th>
        <th>Unit</th>
        <th>Qty</th>
        {{#unless (eq type 'challan')}}
        <th>Unit Price</th>
        <th>Total Price</th>
        {{/unless}}
      </tr>
    </thead>
    <tbody>
      {{#each items}}
      <tr>
        <td>{{increment @index}}</td>
        <td class="desc-col">{{this.description}}</td>
        <td>{{this.unit}}</td>
        <td>{{this.qty}}</td>
        {{#unless (eq ../type 'challan')}}
        <td>{{formatCurrency this.unit_price ../currency}}</td>
        <td>{{formatCurrency this.total_price ../currency}}</td>
        {{/unless}}
      </tr>
      {{/each}}
      {{#unless (eq type 'challan')}}
      {{#if has_discount}}
      <tr>
        <td colspan="5" style="text-align: right;">Sub Total=</td>
        <td>{{formatCurrency subtotal currency}}</td>
      </tr>
      <tr>
        <td colspan="5" style="text-align: right;">Discount ({{discount}}%)=</td>
        <td>{{formatCurrency discount_amount currency}}</td>
      </tr>
      {{/if}}
      {{#if has_tax}}
      <tr>
        <td colspan="5" style="text-align: right;">Tax/VAT ({{tax}}%)=</td>
        <td>{{formatCurrency tax_amount currency}}</td>
      </tr>
      {{/if}}
      <tr class="grand-total-row">
        <td colspan="5" style="text-align: right;">Grand Total ({{currency}})</td>
        <td>{{formatCurrency grand_total currency}}</td>
      </tr>
      {{/unless}}
    </tbody>
  </table>

  {{#if (eq type 'proposal')}}
  <div class="amount-words">
    <span style="text-decoration: underline;">In Words: {{amount_in_words}} Only.</span>
  </div>
  <div class="terms-section">
    <div class="terms-title">Terms & Condition</div>
    <ol style="list-style-type: decimal-leading-zero; font-weight: bold;">
      {{#each proposal_terms_list}}
      <li><span style="font-weight: normal;">{{this}}</span></li>
      {{/each}}
    </ol>
  </div>

  <div class="signature-section-proposal">
    <div class="company-sig-proposal">
      <div class="company-sig-header-proposal">For Electrotech Solution</div>
      <div class="signature-img-placeholder" style="margin-bottom: -5px; position: relative; z-index: 1;">
        {{#if generator.signatureBase64}}
          <img src="{{generator.signatureBase64}}" style="max-height: 55px; width: auto;" />
        {{else}}
          <div style="font-family: 'Brush Script MT', cursive; font-size: 30px;">{{#if generator.name}}{{generator.name}}{{else}}Sal{{/if}}</div>
        {{/if}}
      </div>
      <div class="company-sig-footer-proposal">
        {{#if generator.name}}{{generator.name}}{{else}}Engr. Saiful Islam{{/if}}<br>
        {{#if generator.designation}}{{generator.designation}}{{else}}Manager (Project & Services){{/if}}<br>
        Cell: {{#if generator.phone_number}}{{generator.phone_number}}{{else}}01820241238{{/if}}
      </div>
    </div>
  </div>
  {{else}}
  {{#unless (eq type 'challan')}}
  <div class="amount-words">
    <span style="text-decoration: underline;">IN Words: {{amount_in_words}} {{currency_text}} Only.</span>
  </div>
  {{/unless}}

  <div class="signature-section">
    <div class="signature-box client-sig">
      Signature of Client
    </div>
    <div class="signature-box company-sig">
      <div class="company-sig-header">For Electrotech Solution</div>
      <div class="signature-img-placeholder" style="margin-bottom: 5px; position: relative; z-index: 1;">
        {{#if generator.signatureBase64}}
          <img src="{{generator.signatureBase64}}" style="max-height: 50px; width: auto; padding-bottom: 5px;" />
        {{else}}
          <div style="font-family: 'Brush Script MT', cursive; font-size: 24px; padding-bottom: 5px;">{{#if generator.name}}{{generator.name}}{{else}}Sal{{/if}}</div>
        {{/if}}
      </div>
      <div class="company-sig-footer">
        {{#if generator.name}}{{generator.name}}{{else}}Engr. Saiful Islam{{/if}}<br>
        {{#if generator.designation}}{{generator.designation}}{{else}}Manager (Project & Services){{/if}}<br>
        Cell: {{#if generator.phone_number}}{{generator.phone_number}}{{else}}01820241238{{/if}}
      </div>
    </div>
  </div>
  {{/if}}

  <div class="footer">
    <div class="footer-title">Electrotech Solution</div>
    <div class="footer-text">
      <strong>Chattogram Office:</strong> Suite: 503, Makka Tower, 4<sup>th</sup> Floor, Chandgao R/A, Rd No 08, Block B, Chattogram-4200, Bangladesh.<br>
      <strong>Dhaka Service Address:</strong> Suite: 4B, House-46, Road 11, Nikunja-2, Dhaka-1229, Bangladesh.
      <div class="footer-contact">
        <strong>Tel:</strong> 01886-663292, 01868-075748 &nbsp;&nbsp;|&nbsp;&nbsp; 
        <strong>Email:</strong> info@etech.com.bd, saif.electrotech@gmail.com &nbsp;&nbsp;|&nbsp;&nbsp; 
        <strong>Web:</strong> etech.com.bd
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

const formatDocumentData = async (docData) => {
  const typeMap = {
    bill: 'Bill',
    invoice: 'Invoice',
    challan: 'Challan',
    proposal: 'Quotation'
  };
  docData.document_title = typeMap[docData.type || 'bill'] || 'Document';
  
  docData.currency = docData.currency || 'BDT';
  docData.currency_symbol = docData.currency === 'USD' ? '$' : '৳';
  docData.currency_text = docData.currency === 'USD' ? 'USD Dollars' : 'BDT Taka';
  
  const subtotal = Number(docData.subtotal) || 0;
  const discountRate = Number(docData.discount) || 0;
  const taxRate = Number(docData.tax) || 0;
  
  docData.discount_amount = (subtotal * discountRate) / 100;
  const subtotalAfterDiscount = subtotal - docData.discount_amount;
  docData.tax_amount = (subtotalAfterDiscount * taxRate) / 100;
  
  docData.has_discount = discountRate > 0;
  docData.has_tax = taxRate > 0;
  docData.discount = discountRate;
  docData.tax = taxRate;

  if (docData.proposal_terms) {
    const lines = docData.proposal_terms.split('\n').filter(line => line.trim());
    docData.proposal_terms_list = lines.map(line => line.replace(/^\d+\.\s*/, '').trim());
  } else {
    docData.proposal_terms_list = [
      'Product Delivery: After receiving Po It will take 3-5 Working days to deliver the product.',
      'Payment Terms: After Successful Product delivery. All payments should be made in account pay Cheque favoring "Electrotech Solution".',
      `Price Validity: This offer is valid for ${docData.proposal_validity || '15 days'}.`
    ];
  }

  docData.logoBase64 = logoBase64;

  if (docData.generator && docData.generator.signature_photo) {
    const sigPath = path.join(__dirname, '../../', docData.generator.signature_photo.replace(/^\//, ''));
    if (fs.existsSync(sigPath)) {
      try {
        const sigBuffer = fs.readFileSync(sigPath);
        const ext = path.extname(sigPath).slice(1) || 'png';
        docData.generator.signatureBase64 = `data:image/${ext === 'jpg' ? 'jpeg' : ext};base64,${sigBuffer.toString('base64')}`;
      } catch (e) {
        console.error('Failed to read signature photo:', e);
      }
    }
  }

  try {
    const barcodeText = `${docData.document_title}-${docData.bill_no}`;
    const pngBuffer = await bwipjs.toBuffer({
      bcid: 'code128',
      text: barcodeText,
      scale: 2,
      height: 10,
      includetext: true,
      textxalign: 'center',
    });
    docData.barcodeBase64 = `data:image/png;base64,${pngBuffer.toString('base64')}`;
  } catch (err) {
    console.error('Barcode generation failed:', err);
  }

  return docData;
};

const generatePdf = async (docData) => {
  docData = await formatDocumentData(docData);
  const templateHtml = getTemplateHtml();
  const template = handlebars.compile(templateHtml);
  const html = template(docData);

  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: 'networkidle0' });
  
  const pdfBuffer = await page.pdf({
    format: 'A4',
    printBackground: true,
    margin: { top: '20px', right: '20px', bottom: '20px', left: '20px' }
  });
  
  await browser.close();
  return pdfBuffer;
};

const generateWord = async (docData) => {
  docData = await formatDocumentData(docData);
  const templateHtml = getTemplateHtml();
  const template = handlebars.compile(templateHtml);
  const html = template(docData);

  const docxBuffer = await HTMLtoDOCX(html, null, {
    table: { row: { cantSplit: true } },
    footer: true,
    pageNumber: true,
  });

  return docxBuffer;
};

const generateExcel = async (docData) => {
  docData = await formatDocumentData(docData);
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Document');

  // If logo exists, add it to Excel
  if (fs.existsSync(logoPath)) {
    try {
      const imageId = workbook.addImage({
        buffer: fs.readFileSync(logoPath),
        extension: 'jpeg',
      });
      worksheet.addImage(imageId, {
        tl: { col: 0, row: 0 },
        ext: { width: 140, height: 60 }
      });
      worksheet.getRow(1).height = 55; // Make row taller for the logo
    } catch (e) {
      console.error('Failed to read logo for Excel:', e);
    }
  }

  // Title
  worksheet.mergeCells('A1:F1');
  worksheet.getCell('A1').value = docData.document_title;
  worksheet.getCell('A1').font = { size: 16, bold: true };
  worksheet.getCell('A1').alignment = { horizontal: 'center', vertical: 'middle' };

  // Headers
  worksheet.addRow([]);
  worksheet.addRow(['SL', 'Description', 'Unit', 'Qty', 'Unit Price', 'Total Price']);
  const headerRow = worksheet.lastRow;
  headerRow.font = { bold: true };
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF6C89F' }
    };
    cell.border = {
      top: { style: 'thin' },
      left: { style: 'thin' },
      bottom: { style: 'thin' },
      right: { style: 'thin' }
    };
  });

  // Items
  let index = 1;
  for (const item of (docData.items || [])) {
    const row = worksheet.addRow([
      index++,
      item.description,
      item.unit,
      item.qty,
      item.unit_price,
      item.total_price
    ]);
    row.eachCell((cell) => {
      cell.border = {
        top: { style: 'thin' },
        left: { style: 'thin' },
        bottom: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
  }

  // Totals
  if (docData.type !== 'challan') {
    if (docData.has_discount) {
      worksheet.addRow(['', '', '', '', 'Sub Total=', docData.subtotal]);
      worksheet.addRow(['', '', '', '', `Discount (${docData.discount}%)=`, docData.discount_amount]);
    }
    if (docData.has_tax) {
      worksheet.addRow(['', '', '', '', `Tax/VAT (${docData.tax}%)=`, docData.tax_amount]);
    }
    const grandTotalRow = worksheet.addRow(['', '', '', '', `Grand Total (${docData.currency})`, docData.grand_total]);
    grandTotalRow.font = { bold: true };
    grandTotalRow.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FFF6C89F' }
      };
    });
  }

  // Adjust column widths
  worksheet.getColumn(1).width = 5;
  worksheet.getColumn(2).width = 40;
  worksheet.getColumn(3).width = 10;
  worksheet.getColumn(4).width = 10;
  worksheet.getColumn(5).width = 15;
  worksheet.getColumn(6).width = 15;

  return await workbook.xlsx.writeBuffer();
};

module.exports = {
  generatePdf,
  generateWord,
  generateExcel
};
