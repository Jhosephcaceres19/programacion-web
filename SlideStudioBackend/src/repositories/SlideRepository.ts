import { pool } from "../config/database.js";

import type { Slide } from "../models/Slide.js";

interface SlideRow {
  id: string;
  project_id: string;
  title: string;
  content: string;
  type: Slide["type"];
  layout: Slide["layout"];
  image_url: string | null;
  author: string | null;
  topic: string | null;
  slide_date: string | null;
  slide_order: number;
  created_at: Date;
  updated_at: Date;
}

function mapSlide(row: SlideRow): Slide {
  return {
    id: row.id,
    projectId: row.project_id,
    title: row.title,
    content: row.content,
    type: row.type,
    layout: row.layout,
    imageUrl: row.image_url ?? undefined,
    author: row.author ?? undefined,
    topic: row.topic ?? undefined,
    date: row.slide_date ?? undefined,
    order: row.slide_order,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export type CreateSlideData = Omit<
  Slide,
  "id" | "projectId" | "createdAt" | "updatedAt"
>;

export type UpdateSlideData = Omit<CreateSlideData, "order"> & {
  order: number;
};

export class SlideRepository {
  async create(slide: Slide): Promise<Slide> {
    const result = await pool.query<SlideRow>(
      `
        INSERT INTO slides (
          id,
          project_id,
          title,
          content,
          type,
          layout,
          image_url,
          author,
          topic,
          slide_date,
          slide_order,
          created_at,
          updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12, $13
        )
        RETURNING *
      `,
      [
        slide.id,
        slide.projectId,
        slide.title,
        slide.content,
        slide.type,
        slide.layout,
        slide.imageUrl ?? null,
        slide.author ?? null,
        slide.topic ?? null,
        slide.date ?? null,
        slide.order,
        slide.createdAt,
        slide.updatedAt,
      ],
    );

    const row = result.rows[0];

    if (!row) {
      throw new Error("No se pudo crear la diapositiva.");
    }

    return mapSlide(row);
  }

  async update(id: string, data: UpdateSlideData, userId: string): Promise<Slide | undefined> {
    const result = await pool.query<SlideRow>(
      `
        UPDATE slides
        SET
          title = $2,
          content = $3,
          type = $4,
          layout = $5,
          image_url = $6,
          author = $7,
          topic = $8,
          slide_date = $9,
          slide_order = $10,
          updated_at = NOW()
        WHERE id = $1 AND EXISTS (
          SELECT 1 FROM projects
          WHERE projects.id = slides.project_id AND projects.user_id = $11
        )
        RETURNING *
      `,
      [
        id,
        data.title,
        data.content,
        data.type,
        data.layout,
        data.imageUrl ?? null,
        data.author ?? null,
        data.topic ?? null,
        data.date ?? null,
        data.order,
        userId,
      ],
    );

    const row = result.rows[0];

    return row ? mapSlide(row) : undefined;
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await pool.query(
      `
        DELETE FROM slides
        WHERE id = $1 AND EXISTS (
          SELECT 1 FROM projects
          WHERE projects.id = slides.project_id AND projects.user_id = $2
        )
      `,
      [id, userId],
    );

    return (result.rowCount ?? 0) > 0;
  }
}
