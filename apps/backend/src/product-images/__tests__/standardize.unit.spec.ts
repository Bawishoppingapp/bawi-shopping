import { standardizeProductImage } from "../standardize"

const photo = {
  buffer: Buffer.from("seller photo"),
  mimetype: "image/png",
  originalname: "shirt.png",
} as Express.Multer.File

afterEach(() => jest.restoreAllMocks())

it("sends the photo as an edit and returns only the generated catalog JPEG", async () => {
  const jpeg = "/9j/AA=="
  const fetchMock = jest.spyOn(globalThis, "fetch").mockResolvedValue(
    Response.json({ data: [{ b64_json: jpeg }] })
  )

  const result = await standardizeProductImage(photo, "test-key")
  const [url, request] = fetchMock.mock.calls[0]
  const form = request?.body as FormData

  expect(url).toBe("https://api.openai.com/v1/images/edits")
  expect(form.get("model")).toBe("gpt-image-1.5")
  expect(form.get("input_fidelity")).toBe("high")
  expect(form.get("size")).toBe("1024x1024")
  expect(await (form.get("image[]") as Blob).text()).toBe("seller photo")
  expect(result).toEqual({
    filename: expect.stringMatching(/\.jpg$/),
    mimeType: "image/jpeg",
    content: jpeg,
    access: "public",
  })
})

it("rejects a response with no generated image", async () => {
  jest.spyOn(globalThis, "fetch").mockResolvedValue(Response.json({ data: [] }))
  await expect(standardizeProductImage(photo, "test-key")).rejects.toThrow("did not return a JPEG")
})
