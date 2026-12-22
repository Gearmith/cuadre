import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LAUNCH_BACKGROUND, LAUNCH_MARK_SIZE, LAUNCH_SCREENS } from "@/lib/launch-screens";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return LAUNCH_SCREENS.map(({ name }) => ({ name }));
}

/** GET /splash/<ancho>x<alto>-<tema>.png: imagen de inicio de iOS, dibujada al compilar. */
export async function GET(_request: Request, { params }: RouteContext<"/splash/[name]">) {
  const { name } = await params;
  const screen = LAUNCH_SCREENS.find((s) => s.name === name);
  if (!screen) return new Response(null, { status: 404 });
  const mark = await readFile(join(process.cwd(), "public/icons/launch-mark.png"), "base64");
  const size = LAUNCH_MARK_SIZE * screen.ratio;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: LAUNCH_BACKGROUND[screen.theme] }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- se dibuja en una imagen, no en una página */}
        <img src={`data:image/png;base64,${mark}`} alt="" width={size} height={size} />
      </div>
    ),
    { width: screen.width, height: screen.height },
  );
}
