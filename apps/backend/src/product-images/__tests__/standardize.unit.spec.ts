import { photoWorkerConfig, standardizeProductImage } from "../standardize"

const photo = {
  buffer: Buffer.from("seller photo"),
  mimetype: "image/png",
  originalname: "shirt.png",
} as Express.Multer.File

const config = { url: "https://photos.example.workers.dev", secret: "test-secret" }

afterEach(() => jest.restoreAllMocks())

it("sends the photo to the worker and returns only the processed JPEG", async () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00])
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(jpeg))

  const result = await standardizeProductImage(photo, config)
  const [url, request] = fetchMock.mock.calls[0]
  const headers = request?.headers as Record<string, string>

  expect(url).toBe(config.url)
  expect(request?.method).toBe("POST")
  expect(headers.Authorization).toBe("Bearer test-secret")
  expect(headers["Content-Type"]).toBe("image/png")
  expect(Buffer.from(request?.body as Uint8Array).toString()).toBe("seller photo")
  expect(result).toEqual({
    filename: expect.stringMatching(/\.jpg$/),
    mimeType: "image/jpeg",
    content: jpeg.toString("base64"),
    access: "public",
  })
})

it("rejects a response that is not a JPEG", async () => {
  jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response("oops"))
  await expect(standardizeProductImage(photo, config)).rejects.toThrow("did not return a JPEG")
})

it("rejects a failed worker call", async () => {
  jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response("no", { status: 502 }))
  await expect(standardizeProductImage(photo, config)).rejects.toThrow("status 502")
})

it("needs both the worker URL and secret", () => {
  expect(photoWorkerConfig({ PHOTO_WORKER_URL: "https://x", PHOTO_WORKER_SECRET: " " } as NodeJS.ProcessEnv)).toBeNull()
  expect(photoWorkerConfig({ PHOTO_WORKER_URL: "https://x", PHOTO_WORKER_SECRET: "s" } as NodeJS.ProcessEnv)).toEqual({ url: "https://x", secret: "s" })
})
