import type { APIRoute } from "astro";
import { getSortedPosts } from "../../lib/content";
import { absolute, isoDate, markdownDocument, markdownResponse } from "../../lib/agent-text";

export const prerender = true;

export async function getStaticPaths() {
  const posts = await getSortedPosts();
  return posts.map((entry) => ({ params: { slug: entry.id }, props: { entry } }));
}

export const GET: APIRoute = ({ props }) => {
  const { entry } = props as { entry: Awaited<ReturnType<typeof getSortedPosts>>[number] };

  const body = markdownDocument({
    title: entry.data.title,
    description: entry.data.description,
    url: absolute(`/posts/${entry.id}/`),
    published: isoDate(entry.data.pubDate),
    body: entry.body ?? "",
  });

  return markdownResponse(body);
};
