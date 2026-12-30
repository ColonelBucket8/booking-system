import { z } from "zod";
import { authResponseSchema, authUserSchema, loginSchema, registerSchema } from "./schemas/auth.js";
import {
  BOOKING_STATUSES,
  bookingSchema,
  createBookingSchema,
  listBookingsResponseSchema,
  updateBookingSchema,
} from "./schemas/bookings.js";
import {
  createRoomSchema,
  roomAvailabilityResponseSchema,
  roomSchema,
  updateRoomSchema,
} from "./schemas/rooms.js";

function toSchema(schema: z.ZodType, io: "input" | "output" = "output") {
  const jsonSchema = z.toJSONSchema(schema, { io, unrepresentable: "any" }) as Record<
    string,
    unknown
  >;
  delete jsonSchema.$schema;
  return jsonSchema;
}

const errorSchema = {
  type: "object",
  properties: {
    error: { type: "string" },
  },
  required: ["error"],
};

const validationErrorSchema = {
  type: "object",
  properties: {
    error: { type: "string" },
    issues: {
      type: "array",
      items: {
        type: "object",
        properties: {
          slot: { type: "string" },
          issues: {
            type: "array",
            items: {
              type: "object",
              properties: {
                message: { type: "string" },
                path: { type: "string" },
              },
              required: ["message"],
            },
          },
        },
        required: ["slot", "issues"],
      },
    },
  },
  required: ["error", "issues"],
};

const bearerSecurity = [{ bearerAuth: [] }];

const jsonError = (description: string) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

const validationError = {
  description: "Validation failed",
  content: { "application/json": { schema: { $ref: "#/components/schemas/ValidationError" } } },
};

const uuidPathParam = (description: string) => ({
  name: "id",
  in: "path",
  required: true,
  description,
  schema: { type: "string", format: "uuid" },
});

export const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "Booking System API",
    version: "1.0.0",
    description: "REST API for managing users, meeting rooms, and room bookings.",
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      Error: errorSchema,
      ValidationError: validationErrorSchema,
      RegisterInput: toSchema(registerSchema, "input"),
      LoginInput: toSchema(loginSchema, "input"),
      AuthUser: toSchema(authUserSchema),
      AuthResponse: toSchema(authResponseSchema),
      Room: toSchema(roomSchema),
      CreateRoomInput: toSchema(createRoomSchema, "input"),
      UpdateRoomInput: toSchema(updateRoomSchema, "input"),
      RoomAvailabilityResponse: toSchema(roomAvailabilityResponseSchema),
      Booking: toSchema(bookingSchema),
      CreateBookingInput: toSchema(createBookingSchema, "input"),
      UpdateBookingInput: toSchema(updateBookingSchema, "input"),
      ListBookingsResponse: toSchema(listBookingsResponseSchema),
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "Liveness check",
        responses: {
          "200": {
            description: "Service is up",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { ok: { type: "boolean" } },
                  required: ["ok"],
                },
              },
            },
          },
        },
      },
    },
    "/health/db": {
      get: {
        tags: ["Health"],
        summary: "Database readiness check",
        responses: {
          "200": {
            description: "Database is connected",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    ok: { type: "boolean" },
                    db: { type: "string" },
                  },
                  required: ["ok", "db"],
                },
              },
            },
          },
          "503": jsonError("Database disconnected"),
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a new user",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/RegisterInput" } },
          },
        },
        responses: {
          "201": {
            description: "User registered",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } },
            },
          },
          "400": validationError,
          "409": jsonError("Email already registered"),
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Log in and receive a JWT",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginInput" } },
          },
        },
        responses: {
          "200": {
            description: "Authenticated",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/AuthResponse" } },
            },
          },
          "400": validationError,
          "401": jsonError("Invalid email or password"),
        },
      },
    },
    "/rooms": {
      get: {
        tags: ["Rooms"],
        summary: "List rooms",
        security: bearerSecurity,
        responses: {
          "200": {
            description: "List of rooms",
            content: {
              "application/json": {
                schema: {
                  type: "array",
                  items: { $ref: "#/components/schemas/Room" },
                },
              },
            },
          },
          "401": jsonError("Unauthorized"),
        },
      },
      post: {
        tags: ["Rooms"],
        summary: "Create a room",
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CreateRoomInput" } },
          },
        },
        responses: {
          "201": {
            description: "Room created",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Room" } } },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "409": jsonError("Room name already exists"),
        },
      },
    },
    "/rooms/{id}": {
      get: {
        tags: ["Rooms"],
        summary: "Get room by ID",
        security: bearerSecurity,
        parameters: [uuidPathParam("Room UUID")],
        responses: {
          "200": {
            description: "Room details",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Room" } } },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Room not found"),
        },
      },
      patch: {
        tags: ["Rooms"],
        summary: "Update a room",
        security: bearerSecurity,
        parameters: [uuidPathParam("Room UUID")],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/UpdateRoomInput" } },
          },
        },
        responses: {
          "200": {
            description: "Room updated",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Room" } } },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Room not found"),
          "409": jsonError("Room name already exists"),
        },
      },
      delete: {
        tags: ["Rooms"],
        summary: "Delete a room",
        security: bearerSecurity,
        parameters: [uuidPathParam("Room UUID")],
        responses: {
          "204": { description: "Room deleted" },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Room not found"),
          "409": jsonError("Cannot delete room with existing bookings"),
        },
      },
    },
    "/rooms/{id}/availability": {
      get: {
        tags: ["Rooms"],
        summary: "Check room availability for a time range",
        security: bearerSecurity,
        parameters: [
          uuidPathParam("Room UUID"),
          {
            name: "from",
            in: "query",
            required: true,
            schema: { type: "string", format: "date-time" },
          },
          {
            name: "to",
            in: "query",
            required: true,
            schema: { type: "string", format: "date-time" },
          },
        ],
        responses: {
          "200": {
            description: "Availability result",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/RoomAvailabilityResponse" },
              },
            },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Room not found"),
        },
      },
    },
    "/bookings": {
      get: {
        tags: ["Bookings"],
        summary: "List bookings for the authenticated user",
        security: bearerSecurity,
        parameters: [
          {
            name: "status",
            in: "query",
            required: false,
            schema: { type: "string", enum: [...BOOKING_STATUSES] },
          },
          {
            name: "roomId",
            in: "query",
            required: false,
            schema: { type: "string", format: "uuid" },
          },
          {
            name: "from",
            in: "query",
            required: false,
            schema: { type: "string", format: "date-time" },
          },
          {
            name: "to",
            in: "query",
            required: false,
            schema: { type: "string", format: "date-time" },
          },
          {
            name: "page",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "limit",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
          },
        ],
        responses: {
          "200": {
            description: "Paginated bookings",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ListBookingsResponse" },
              },
            },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
        },
      },
      post: {
        tags: ["Bookings"],
        summary: "Create a booking",
        security: bearerSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CreateBookingInput" } },
          },
        },
        responses: {
          "201": {
            description: "Booking created",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Booking" } } },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "409": jsonError("Room already booked for this time slot"),
        },
      },
    },
    "/bookings/{id}": {
      get: {
        tags: ["Bookings"],
        summary: "Get booking by ID",
        security: bearerSecurity,
        parameters: [uuidPathParam("Booking UUID")],
        responses: {
          "200": {
            description: "Booking details",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Booking" } } },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Booking not found"),
        },
      },
      patch: {
        tags: ["Bookings"],
        summary: "Update or reschedule a booking",
        security: bearerSecurity,
        parameters: [uuidPathParam("Booking UUID")],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/UpdateBookingInput" } },
          },
        },
        responses: {
          "200": {
            description: "Booking updated",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Booking" } } },
          },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Booking not found"),
          "409": jsonError("Room already booked for this time slot"),
        },
      },
      delete: {
        tags: ["Bookings"],
        summary: "Delete a booking",
        security: bearerSecurity,
        parameters: [uuidPathParam("Booking UUID")],
        responses: {
          "204": { description: "Booking deleted" },
          "400": validationError,
          "401": jsonError("Unauthorized"),
          "404": jsonError("Booking not found"),
        },
      },
    },
  },
};

export const docsHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Booking System API Docs</title>
  </head>
  <body>
    <script id="api-reference" data-url="/openapi.json"></script>
    <script src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"></script>
  </body>
</html>
`;
