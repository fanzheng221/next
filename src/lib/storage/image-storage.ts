/**
 * 图像存储工具
 *
 * 处理图像的保存和管理：
 * - 本地文件系统存储（临时方案）
 * - Base64 编码转换
 * - 文件名生成
 * - 清理过期文件
 */

import { promises as fs } from 'fs';
import { join } from 'path';
import { nanoid } from 'nanoid';

// 图像存储目录
const STORAGE_DIR = join(process.cwd(), 'public', 'generated-images');
const MAX_AGE_MS = 24 * 60 * 60 * 1000; // 24小时

/**
 * 确保存储目录存在
 */
async function ensureStorageDir(): Promise<void> {
  try {
    await fs.access(STORAGE_DIR);
  } catch {
    await fs.mkdir(STORAGE_DIR, { recursive: true });
    console.log('Created image storage directory:', STORAGE_DIR);
  }
}

/**
 * 保存图像 Buffer 到本地文件系统
 * @param imageBuffer - 图像数据
 * @param prefix - 文件名前缀
 * @returns 公开访问的 URL 路径
 */
export async function saveImageToLocal(
  imageBuffer: Buffer,
  prefix: string = 'shot'
): Promise<string> {
  await ensureStorageDir();

  // 生成唯一文件名
  const filename = `${prefix}-${nanoid()}.png`;
  const filepath = join(STORAGE_DIR, filename);

  // 保存文件
  await fs.writeFile(filepath, imageBuffer);
  console.log('Saved image to:', filepath);

  // 返回公开访问路径
  return `/generated-images/${filename}`;
}

/**
 * 保存 Base64 图像到本地文件系统
 * @param base64Data - Base64 编码的图像数据
 * @param prefix - 文件名前缀
 * @returns 公开访问的 URL 路径
 */
export async function saveBase64ImageToLocal(
  base64Data: string,
  prefix: string = 'shot'
): Promise<string> {
  // 提取 Base64 数据
  const base64String = base64Data.replace(/^data:image\/\w+;base64,/, '');
  const imageBuffer = Buffer.from(base64String, 'base64');

  return saveImageToLocal(imageBuffer, prefix);
}

/**
 * 删除本地图像文件
 */
export async function deleteLocalImage(url: string): Promise<void> {
  try {
    const filename = url.split('/').pop();
    if (filename) {
      const filepath = join(STORAGE_DIR, filename);
      await fs.unlink(filepath);
      console.log('Deleted image:', filepath);
    }
  } catch (error) {
    console.error('Failed to delete image:', error);
  }
}

/**
 * 清理过期的图像文件
 */
export async function cleanupOldImages(): Promise<void> {
  try {
    await ensureStorageDir();
    const files = await fs.readdir(STORAGE_DIR);
    const now = Date.now();

    for (const file of files) {
      const filepath = join(STORAGE_DIR, file);
      const stats = await fs.stat(filepath);

      // 删除超过 MAX_AGE_MS 的文件
      if (now - stats.mtimeMs > MAX_AGE_MS) {
        await fs.unlink(filepath);
        console.log('Cleaned up old image:', file);
      }
    }
  } catch (error) {
    console.error('Failed to cleanup old images:', error);
  }
}

/**
 * 估算图像文件大小（用于配额管理）
 */
export function estimateImageSize(
  width: number,
  height: number,
  format: 'png' | 'jpeg' | 'webp' = 'png'
): number {
  const bytesPerPixel = format === 'png' ? 4 : format === 'jpeg' ? 3 : 2;
  return width * height * bytesPerPixel;
}

/**
 * 检查是否为本地路径
 */
export function isLocalPath(imagePath: string): boolean {
  return imagePath.startsWith('/generated-images/') || imagePath.startsWith('/uploads/images/');
}

/**
 * 从 URL 下载图片并保存到本地
 */
export async function saveFromUrl(imageUrl: string, prefix: string = 'img'): Promise<string> {
  await ensureStorageDir();

  const response = await fetch(imageUrl);
  if (!response.ok) {
    throw new Error(`下载图片失败: ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const imageBuffer = Buffer.from(arrayBuffer);

  return saveImageToLocal(imageBuffer, prefix);
}

/**
 * 批量保存图片
 */
export async function saveBatch(imageUrls: string[], prefix: string = 'batch'): Promise<string[]> {
  const results: string[] = [];

  for (const url of imageUrls) {
    try {
      const localPath = await saveFromUrl(url, prefix);
      results.push(localPath);
    } catch (error) {
      console.error(`保存图片失败 (${url}):`, error);
      results.push(url);
    }
  }

  return results;
}
