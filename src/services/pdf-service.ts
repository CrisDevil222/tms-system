import puppeteerCore from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

export async function renderHtmlToPdf(htmlContent: string): Promise<Buffer> {
  let browser;
  try {
    const isVercel = Boolean(process.env.VERCEL);

    if (isVercel) {
      const executablePath = await chromium.executablePath();
      browser = await puppeteerCore.launch({
        executablePath,
        args: chromium.args,
        headless: (chromium as any).headless ?? true,
        defaultViewport: (chromium as any).defaultViewport,
      });
    } else {
      const { default: puppeteer } = await import('puppeteer');
      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
    }

    const page = await browser.newPage();

    // Set HTML content
    await page.setContent(htmlContent, { waitUntil: 'domcontentloaded' });

    // Generate PDF
    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: {
        top: '20mm',
        right: '20mm',
        bottom: '20mm',
        left: '20mm'
      }
    });

    return Buffer.from(pdfBuffer);
  } catch (error) {
    console.error("Lỗi khi render PDF:", error);
    throw error;
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

/**
 * Replaces placeholders in the format {{key}} or <span data-variable="key">...</span> with actual values from data object.
 */
export function mapDataToTemplate(htmlTemplate: string, data: any): string {
  if (!htmlTemplate) return "";

  // Combine both regex patterns (Handle {{key}} and <span data-variable="key">)
  let processedHtml = htmlTemplate;

  // 1. Replace <span data-variable="key">...</span>
  processedHtml = processedHtml.replace(/<span[^>]*data-variable="([^"]+)"[^>]*>.*?<\/span>/g, (match, key) => {
    return getValueFromData(key, data);
  });

  // 2. Replace {{key}}
  processedHtml = processedHtml.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    return getValueFromData(key, data);
  });

  return processedHtml;
}

function getValueFromData(key: string, data: any): string {
  const trimmedKey = key.trim();
  const keys = trimmedKey.split('.');
  let value = data;

  for (const k of keys) {
    if (value && typeof value === 'object' && k in value) {
      value = value[k];
    } else {
      value = undefined;
      break;
    }
  }

  if (value === undefined || value === null) {
    return "";
  }

  return String(value);
}
