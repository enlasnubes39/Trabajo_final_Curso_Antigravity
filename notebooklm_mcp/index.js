import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { CallToolRequestSchema, ListToolsRequestSchema } from "@modelcontextprotocol/sdk/types.js";
import puppeteer from 'puppeteer';

const server = new Server(
  { name: "notebooklm-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "query_notebooklm",
        description: "Envía una consulta a NotebookLM y devuelve la respuesta",
        inputSchema: {
          type: "object",
          properties: {
            notebookUrl: { type: "string", description: "La URL de tu cuaderno en NotebookLM" },
            query: { type: "string", description: "La pregunta que quieres hacerle al cuaderno" }
          },
          required: ["notebookUrl", "query"]
        }
      }
    ]
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "query_notebooklm") {
    const { notebookUrl, query } = request.params.arguments;
    
    // Abre un navegador que podrás ver para iniciar sesión la primera vez
    const browser = await puppeteer.launch({ 
      headless: false, 
      userDataDir: "./google-session" 
    });
    
    try {
      const page = await browser.newPage();
      await page.goto(notebookUrl, { waitUntil: 'networkidle2' });

      // Esperar 15 segundos extra para asegurar que todo carga o para permitir inicio de sesión
      await new Promise(r => setTimeout(r, 15000));

      const chatInputSelector = 'textarea'; 
      await page.waitForSelector(chatInputSelector, { timeout: 30000 });
      
      await page.type(chatInputSelector, query);
      await page.keyboard.press('Enter');

      // Esperar a que la IA responda
      await new Promise(r => setTimeout(r, 15000)); 

      const responseText = await page.evaluate(() => {
        // Un selector genérico para capturar el texto
        const bubbles = Array.from(document.querySelectorAll('div'));
        const response = bubbles.reverse().find(b => b.innerText && b.innerText.includes('NotebookLM'));
        return response ? response.innerText : "Respuesta enviada pero no pude extraer el texto. Revisa la ventana abierta.";
      });

      await browser.close();
      
      return {
        content: [{ type: "text", text: responseText }]
      };
    } catch (error) {
      await browser.close();
      return {
        content: [{ type: "text", text: `Error: ${error.message}. Asegúrate de haber iniciado sesión en Google.` }],
        isError: true
      };
    }
  }
  throw new Error("Herramienta no encontrada");
});

const transport = new StdioServerTransport();
await server.connect(transport);
console.log("Servidor MCP de NotebookLM iniciado");
