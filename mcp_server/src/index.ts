#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import fetch from "node-fetch";
import { z } from "zod";

// Environment configuration
const API_BASE_URL =
  process.env.STUDYMATE_API_URL || "http://localhost:3000/api";
const AUTH_TOKEN = process.env.STUDYMATE_AUTH_TOKEN || "";

// Helper function for API requests
async function apiRequest(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    requireAuth?: boolean;
  } = {},
) {
  const { method = "GET", body, requireAuth = true } = options;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (requireAuth && AUTH_TOKEN) {
    headers["Authorization"] = `Bearer ${AUTH_TOKEN}`;
  }

  const url = `${API_BASE_URL}${endpoint}`;

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error (${response.status}): ${errorText}`);
    }

    return await response.json();
  } catch (error) {
    throw new Error(`Failed to fetch ${endpoint}: ${error}`);
  }
}

// Create the MCP server
const server = new Server(
  {
    name: "studymate-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
      resources: {},
    },
  },
);

// Tool: List study sets
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "list_study_sets",
        description:
          "List all study sets for the authenticated user. Can filter by search query, sort order, and tags.",
        inputSchema: {
          type: "object",
          properties: {
            search: {
              type: "string",
              description: "Search term for title or description",
            },
            sort: {
              type: "string",
              enum: ["updatedAt", "createdAt", "title", "cardCount"],
              description: "Sort order (default: updatedAt)",
            },
            tag: {
              type: "string",
              description: "Filter by exact tag match",
            },
          },
        },
      },
      {
        name: "get_study_set",
        description: "Get a specific study set by ID, including all its cards",
        inputSchema: {
          type: "object",
          properties: {
            setId: {
              type: "string",
              description: "The ID of the study set",
            },
          },
          required: ["setId"],
        },
      },
      {
        name: "create_study_set",
        description: "Create a new study set with optional cards",
        inputSchema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "Title of the study set",
            },
            description: {
              type: "string",
              description: "Optional description",
            },
            termLanguage: {
              type: "string",
              description: "Language code for terms (e.g., 'en', 'fr')",
            },
            definitionLanguage: {
              type: "string",
              description: "Language code for definitions",
            },
            visibility: {
              type: "string",
              enum: ["private", "password", "class", "public"],
              description: "Visibility setting (default: private)",
            },
            tags: {
              type: "array",
              items: { type: "string" },
              description: "Array of tags",
            },
            cards: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  term: { type: "string" },
                  definition: { type: "string" },
                  hint: { type: "string" },
                  notes: { type: "string" },
                },
                required: ["term", "definition"],
              },
              description: "Array of cards to add to the set",
            },
          },
          required: ["title"],
        },
      },
      {
        name: "update_study_set",
        description: "Update an existing study set",
        inputSchema: {
          type: "object",
          properties: {
            setId: {
              type: "string",
              description: "The ID of the study set",
            },
            title: { type: "string" },
            description: { type: "string" },
            visibility: {
              type: "string",
              enum: ["private", "password", "class", "public"],
            },
            tags: {
              type: "array",
              items: { type: "string" },
            },
          },
          required: ["setId"],
        },
      },
      {
        name: "delete_study_set",
        description: "Soft delete a study set",
        inputSchema: {
          type: "object",
          properties: {
            setId: {
              type: "string",
              description: "The ID of the study set",
            },
          },
          required: ["setId"],
        },
      },
      {
        name: "import_study_set",
        description: "Import a study set from text or CSV format",
        inputSchema: {
          type: "object",
          properties: {
            title: {
              type: "string",
              description: "Title for the imported set",
            },
            description: {
              type: "string",
              description: "Optional description",
            },
            format: {
              type: "string",
              enum: ["csv", "text"],
              description: "Format of the content (default: text)",
            },
            content: {
              type: "string",
              description:
                "Card data with one card per line. Supports formats: 'term,definition', 'term - definition', 'term|definition', or tab-separated",
            },
          },
          required: ["content"],
        },
      },
      {
        name: "add_card",
        description: "Add a card to a study set",
        inputSchema: {
          type: "object",
          properties: {
            setId: {
              type: "string",
              description: "The ID of the study set",
            },
            term: {
              type: "string",
              description: "Term text",
            },
            definition: {
              type: "string",
              description: "Definition text",
            },
            hint: { type: "string" },
            notes: { type: "string" },
            position: {
              type: "number",
              description: "Position in the set (defaults to end)",
            },
          },
          required: ["setId", "term", "definition"],
        },
      },
      {
        name: "update_card",
        description: "Update a card in a study set",
        inputSchema: {
          type: "object",
          properties: {
            setId: { type: "string" },
            cardId: { type: "string" },
            term: { type: "string" },
            definition: { type: "string" },
            hint: { type: "string" },
            notes: { type: "string" },
            starred: { type: "boolean" },
            position: { type: "number" },
          },
          required: ["setId", "cardId"],
        },
      },
      {
        name: "delete_card",
        description: "Delete a card from a study set",
        inputSchema: {
          type: "object",
          properties: {
            setId: { type: "string" },
            cardId: { type: "string" },
          },
          required: ["setId", "cardId"],
        },
      },
      {
        name: "get_set_progress",
        description: "Get spaced repetition progress for a study set",
        inputSchema: {
          type: "object",
          properties: {
            setId: { type: "string" },
          },
          required: ["setId"],
        },
      },
      {
        name: "list_folders",
        description: "List all folders for the authenticated user",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "get_folder",
        description: "Get a folder with its study sets",
        inputSchema: {
          type: "object",
          properties: {
            folderId: { type: "string" },
          },
          required: ["folderId"],
        },
      },
      {
        name: "create_folder",
        description: "Create a new folder",
        inputSchema: {
          type: "object",
          properties: {
            name: { type: "string" },
            description: { type: "string" },
          },
          required: ["name"],
        },
      },
      {
        name: "add_set_to_folder",
        description: "Add a study set to a folder",
        inputSchema: {
          type: "object",
          properties: {
            folderId: { type: "string" },
            setId: { type: "string" },
          },
          required: ["folderId", "setId"],
        },
      },
      {
        name: "get_study_queue",
        description: "Get the study queue for a set (due and new cards)",
        inputSchema: {
          type: "object",
          properties: {
            setId: { type: "string" },
            limit: {
              type: "number",
              description: "Max cards to return (default: 20, max: 100)",
            },
          },
          required: ["setId"],
        },
      },
      {
        name: "record_study_answer",
        description: "Record a study answer for spaced repetition",
        inputSchema: {
          type: "object",
          properties: {
            setId: { type: "string" },
            cardId: { type: "string" },
            correct: { type: "boolean" },
            responseMs: {
              type: "number",
              description: "Response time in milliseconds",
            },
            sessionId: {
              type: "string",
              description: "Optional session ID to continue a session",
            },
          },
          required: ["setId", "cardId", "correct"],
        },
      },
      {
        name: "get_user_stats",
        description:
          "Get user study statistics including daily goal, streak, and totals",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "get_recent_sets",
        description: "Get recently studied or updated sets",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "get_current_user",
        description: "Get the current authenticated user's profile",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
    ],
  };
});

// Tool execution handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "list_study_sets": {
        const params = new URLSearchParams();
        if (args?.search) params.append("search", args.search as string);
        if (args?.sort) params.append("sort", args.sort as string);
        if (args?.tag) params.append("tag", args.tag as string);
        const query = params.toString() ? `?${params.toString()}` : "";
        const data = await apiRequest(`/sets${query}`);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_study_set": {
        const data = await apiRequest(`/sets/${args?.setId}`, {
          requireAuth: false,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "create_study_set": {
        const data = await apiRequest("/sets", {
          method: "POST",
          body: args,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "update_study_set": {
        const { setId, ...updateData } = args as any;
        const data = await apiRequest(`/sets/${setId}`, {
          method: "PATCH",
          body: updateData,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "delete_study_set": {
        const data = await apiRequest(`/sets/${args?.setId}`, {
          method: "DELETE",
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "import_study_set": {
        const data = await apiRequest("/sets/import", {
          method: "POST",
          body: args,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "add_card": {
        const { setId, ...cardData } = args as any;
        const data = await apiRequest(`/sets/${setId}/cards`, {
          method: "POST",
          body: cardData,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "update_card": {
        const { setId, cardId, ...updateData } = args as any;
        const data = await apiRequest(`/sets/${setId}/cards/${cardId}`, {
          method: "PATCH",
          body: updateData,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "delete_card": {
        const { setId, cardId } = args as any;
        const data = await apiRequest(`/sets/${setId}/cards/${cardId}`, {
          method: "DELETE",
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_set_progress": {
        const data = await apiRequest(`/sets/${args?.setId}/progress`);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "list_folders": {
        const data = await apiRequest("/folders");
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_folder": {
        const data = await apiRequest(`/folders/${args?.folderId}`);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "create_folder": {
        const data = await apiRequest("/folders", {
          method: "POST",
          body: args,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "add_set_to_folder": {
        const { folderId, setId } = args as any;
        const data = await apiRequest(`/folders/${folderId}/sets`, {
          method: "POST",
          body: { setId },
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_study_queue": {
        const params = new URLSearchParams();
        params.append("setId", args?.setId as string);
        if (args?.limit) params.append("limit", String(args.limit));
        const data = await apiRequest(`/study/queue?${params.toString()}`);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "record_study_answer": {
        const { setId, ...answerData } = args as any;
        const data = await apiRequest(`/study/${setId}/learn/answer`, {
          method: "POST",
          body: answerData,
        });
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_user_stats": {
        const data = await apiRequest("/me/stats");
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_recent_sets": {
        const data = await apiRequest("/me/recents");
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      case "get_current_user": {
        const data = await apiRequest("/auth/me");
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(data, null, 2),
            },
          ],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: `Error: ${error instanceof Error ? error.message : String(error)}`,
        },
      ],
      isError: true,
    };
  }
});

// Resource handlers (for browsing study sets and folders)
server.setRequestHandler(ListResourcesRequestSchema, async () => {
  try {
    const [setsData, foldersData] = await Promise.all([
      apiRequest("/sets"),
      apiRequest("/folders"),
    ]);

    const resources = [];

    // Add study sets as resources
    if (
      setsData &&
      typeof setsData === "object" &&
      "sets" in setsData &&
      Array.isArray(setsData.sets)
    ) {
      for (const set of setsData.sets) {
        if (set && typeof set === "object" && "id" in set && "title" in set) {
          resources.push({
            uri: `studymate://sets/${set.id}`,
            name: String(set.title),
            description:
              "description" in set && set.description
                ? String(set.description)
                : `Study set with ${("cardCount" in set && set.cardCount) || 0} cards`,
            mimeType: "application/json",
          });
        }
      }
    }

    // Add folders as resources
    if (
      foldersData &&
      typeof foldersData === "object" &&
      "folders" in foldersData &&
      Array.isArray(foldersData.folders)
    ) {
      for (const folder of foldersData.folders) {
        if (
          folder &&
          typeof folder === "object" &&
          "id" in folder &&
          "name" in folder
        ) {
          resources.push({
            uri: `studymate://folders/${folder.id}`,
            name: String(folder.name),
            description:
              "description" in folder && folder.description
                ? String(folder.description)
                : `Folder with ${("setCount" in folder && folder.setCount) || 0} sets`,
            mimeType: "application/json",
          });
        }
      }
    }

    return { resources };
  } catch (error) {
    return { resources: [] };
  }
});

server.setRequestHandler(ReadResourceRequestSchema, async (request) => {
  const { uri } = request.params;

  try {
    if (uri.startsWith("studymate://sets/")) {
      const setId = uri.replace("studymate://sets/", "");
      const data = await apiRequest(`/sets/${setId}`, { requireAuth: false });
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    } else if (uri.startsWith("studymate://folders/")) {
      const folderId = uri.replace("studymate://folders/", "");
      const data = await apiRequest(`/folders/${folderId}`);
      return {
        contents: [
          {
            uri,
            mimeType: "application/json",
            text: JSON.stringify(data, null, 2),
          },
        ],
      };
    } else {
      throw new Error(`Unknown resource URI: ${uri}`);
    }
  } catch (error) {
    throw new Error(
      `Failed to read resource: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Studymate MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
