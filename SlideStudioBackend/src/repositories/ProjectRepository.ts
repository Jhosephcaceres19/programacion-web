
import type { PoolClient, QueryResultRow } from 'pg';

import { pool } from '../config/database.js';

import type { Project } from '../models/Project.js';
import type { Slide } from '../models/Slide.js';

interface ProjectRow extends QueryResultRow {
  id: string;
  name: string;
  description: string | null;
  created_at: Date;
  updated_at: Date;
}

interface SlideRow extends QueryResultRow {
  id: string;
  project_id: string;
  title: string;
  content: string;
  type: Slide['type'];
  layout: Slide['layout'];
  image_url: string | null;
  author: string | null;
  topic: string | null;
  slide_date: string | null;
  slide_order: number;
  created_at: Date;
  updated_at: Date;
}

function toIso(value: Date): string {
  return value.toISOString();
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
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapProject(
  row: ProjectRow,
  slides: Slide[],
): Project {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    slide: slides,
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

async function getSlides(
  client: PoolClient,
  projectId: string,
): Promise<Slide[]> {
  const result = await client.query<SlideRow>(
    `
      SELECT *
      FROM slides
      WHERE project_id = $1
      ORDER BY slide_order ASC
    `,
    [projectId],
  );

  return result.rows.map(mapSlide);
}

export class ProjectRepository {

  async getAll(userId: string): Promise<Project[]> {
    const client = await pool.connect();

    try {
      const projectsResult = await client.query<ProjectRow>(
        `
          SELECT *
          FROM projects
          WHERE user_id = $1
          ORDER BY updated_at DESC
        `,
        [userId],
      );

      if (projectsResult.rows.length === 0) {
        return [];
      }

      const projectIds = projectsResult.rows.map(
        (project) => project.id,
      );

      const slidesResult = await client.query<SlideRow>(
        `
          SELECT *
          FROM slides
          WHERE project_id = ANY($1::uuid[])
          ORDER BY slide_order ASC
        `,
        [projectIds],
      );

      const slidesByProject = new Map<string, Slide[]>();

      for (const row of slidesResult.rows) {
        const slide = mapSlide(row);

        const current =
          slidesByProject.get(row.project_id) ?? [];

        current.push(slide);

        slidesByProject.set(row.project_id, current);
      }

      return projectsResult.rows.map((row) =>
        mapProject(
          row,
          slidesByProject.get(row.id) ?? [],
        ),
      );

    } finally {
      client.release();
    }
  }

  async getById(id: string, userId: string): Promise<Project | undefined> {
    const client = await pool.connect();

    try {
      const result = await client.query<ProjectRow>(
        `
          SELECT *
          FROM projects
          WHERE id = $1 AND user_id = $2
        `,
        [id, userId],
      );

      const row = result.rows[0];

      if (!row) {
        return undefined;
      }

      const slides = await getSlides(client, id);

      return mapProject(row, slides);

    } finally {
      client.release();
    }
  }

  async save(project: Project, userId: string): Promise<void> {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      await client.query(
        `
          INSERT INTO projects (
            id,
            name,
            description,
            user_id,
            created_at,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6)

          ON CONFLICT (id)
          DO UPDATE SET
            name = EXCLUDED.name,
            description = EXCLUDED.description,
            user_id = EXCLUDED.user_id,
            updated_at = EXCLUDED.updated_at
        `,
        [
          project.id,
          project.name,
          project.description ?? null,
          userId,
          project.createdAt,
          project.updatedAt,
        ],
      );

      const slideIds = project.slide.map((slide) => slide.id);

      // Solo elimina diapositivas que ya no existen en el proyecto.
      await client.query(
        `DELETE FROM slides
         WHERE project_id = $1 AND NOT (id = ANY($2::uuid[]))`,
        [project.id, slideIds],
      );

      // Una sola consulta por lote evita un viaje a Neon por cada diapositiva.
      if (project.slide.length > 0) {
        const values: unknown[] = [];
        const rows = project.slide.map((slide, index) => {
          const offset = index * 13;
          values.push(
            slide.id, project.id, slide.title, slide.content, slide.type,
            slide.layout, slide.imageUrl ?? null, slide.author ?? null,
            slide.topic ?? null, slide.date ?? null, slide.order,
            slide.createdAt, slide.updatedAt,
          );
          return `(${Array.from({ length: 13 }, (_, column) => `$${offset + column + 1}`).join(', ')})`;
        });

        await client.query(
          `INSERT INTO slides (
             id, project_id, title, content, type, layout, image_url,
             author, topic, slide_date, slide_order, created_at, updated_at
           ) VALUES ${rows.join(', ')}
           ON CONFLICT (id) DO UPDATE SET
             project_id = EXCLUDED.project_id,
             title = EXCLUDED.title,
             content = EXCLUDED.content,
             type = EXCLUDED.type,
             layout = EXCLUDED.layout,
             image_url = EXCLUDED.image_url,
             author = EXCLUDED.author,
             topic = EXCLUDED.topic,
             slide_date = EXCLUDED.slide_date,
             slide_order = EXCLUDED.slide_order,
             updated_at = EXCLUDED.updated_at`,
          values,
        );
      }

      await client.query('COMMIT');

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;

    } finally {
      client.release();
    }
  }

  async delete(id: string, userId: string): Promise<boolean> {
    const result = await pool.query(
      `
        DELETE FROM projects
        WHERE id = $1 AND user_id = $2
      `,
      [id, userId],
    );

    return (result.rowCount ?? 0) > 0;
  }
}
