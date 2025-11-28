import { Context, Schema, h } from 'koishi'
import sharp from 'sharp'

export const name = 'gouqi-image-edit'

export interface Config { }

export const Config: Schema<Config> = Schema.object({})

export function apply(ctx: Context) {
  ctx.command('imageEdit', '图片编辑').alias("图片编辑")
  ctx.command('imageEdit.flip', '水平翻转引用的图片').alias("图片编辑-水平翻转")
    .action(async ({ session, options: options2 }, input) => {
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));
      // 如果没有找到图片，则提示用户
      if (!imgList.length) {
        return '您回复的消息中没有找到图片。'
      }
      const imageUrl = imgList[0]?.attrs?.src
      if (!imageUrl) {
        return '无法获取图片地址。'
      }
      try {

        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' })

        // 1. 创建 sharp 实例
        const image = sharp(imageBuffer, { animated: true });

        // 2. 调用 .metadata() 获取图片元信息
        const metadata = await image.metadata();
        const format = metadata.format; // 这就是图片格式，例如 'jpeg', 'png', 'gif', 'webp' 等

        // 3. 在同一个实例上执行翻转操作并输出 Buffer
        const flippedImageBuffer = await image.flop(true).toBuffer();

        // 4. 使用获取到的格式来构建正确的 MIME 类型并发送
        //    MIME 类型通常是 'image/jpeg', 'image/png' 等
        //    h.img 是 h('img', ...) 的简写形式，第二个参数就是 MIME type
        const mimeType = `image/${format}`;
        // 可以用下面几种方法发送图片
        // 方法一：
        // await session.send(h.img(flippedImageBuffer, mimeType));
        // 方法二：
        // return h.img(flippedImageBuffer, mimeType);
        // 方法三：
        // flippedImageBuffer 就是一个标准的 Node.js Buffer 对象，也可以用buffer.toString('base64')
        // 注意这里还要加上data:image/${format};base64,
        // const base64String = flippedImageBuffer.toString('base64')
        // const dataUrl = `data:image/${format};base64,${base64String}`
        // return h.image(dataUrl)
        return h.img(flippedImageBuffer, mimeType);
      } catch (error) {
        // 如果处理过程中出现错误，在日志中记录，并向用户发送失败提示
        ctx.logger.warn('图片翻转失败:', error)
        return '图片处理失败了，可能是图片太大或格式不受支持。'
      }
    }
    )

  ctx.command('imageEdit.vflip', '垂直翻转引用的图片').alias("图片编辑-垂直翻转")
    .action(async ({ session, options: options2 }, input) => {
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      // 如果没有找到图片，则提示用户
      if (!imgList.length) {
        return '请发送或回复一张图片。'
      }
      const imageUrl = imgList[0]?.attrs?.src
      if (!imageUrl) {
        return '无法获取图片地址。'
      }

      try {
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' })

        // 1. 创建 sharp 实例
        const image = sharp(imageBuffer, { animated: true });

        // 2. 调用 .metadata() 获取图片元信息
        const metadata = await image.metadata();
        const format = metadata.format; // 这就是图片格式，例如 'jpeg', 'png', 'gif', 'webp' 等

        // 3. 在同一个实例上执行翻转操作并输出 Buffer
        //    将 .flop(true) 修改为 .flip() 来实现垂直翻转
        const flippedImageBuffer = await image.flip().toBuffer();

        // 4. 使用获取到的格式来构建正确的 MIME 类型并发送
        const mimeType = `image/${format}`;
        return h.img(flippedImageBuffer, mimeType);

      } catch (error) {
        // 如果处理过程中出现错误，在日志中记录，并向用户发送失败提示
        ctx.logger.warn('图片翻转失败:', error)
        return '图片处理失败了，可能是图片太大或格式不受支持。'
      }
    }
    )

  ctx.command('imageEdit.rotate', '旋转图片指定的角度，默认为90度').alias("图片编辑-旋转")
    .option('angle', '-a <angle:number>', { fallback: 90 })
    .action(async ({ session, options: options2 }, input) => {
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      if (!imgList.length) {
        return '请在指令后附上图片，或回复一张图片。';
      }

      const imageUrl = imgList[0]?.attrs?.src;
      if (!imageUrl) {
        return '无法获取图片地址。';
      }

      const angle = options2['angle'];
      try {
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' });
        const image = sharp(imageBuffer, { animated: true });
        const metadata = await image.metadata();
        const format = metadata.format;
        const rotatedImageBuffer = await image.rotate(angle).toBuffer();
        const mimeType = `image/${format}`;
        return h.img(rotatedImageBuffer, mimeType);
      } catch (error) {
        ctx.logger.warn('图片旋转失败:', error);
        return '图片处理失败了，可能是图片太大或格式不受支持。';
      }
    });


  ctx.command('imageEdit.grayscale', '将图片转为黑白图').alias("图片编辑-黑白")
    .action(async ({ session }, input) => { // action 中只需要 session 即可满足需求
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      if (!imgList.length) {
        return '请在指令后附上图片，或回复一张图片。';
      }

      const imageUrl = imgList[0]?.attrs?.src;
      if (!imageUrl) {
        return '无法获取图片地址。';
      }

      try {
        // 下载图片 Buffer
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' });

        // 1. 创建 sharp 实例，并开启 GIF 支持
        const image = sharp(imageBuffer, { animated: true });

        // 2. 调用 .metadata() 获取图片元信息
        const metadata = await image.metadata();
        const format = metadata.format; // 获取图片原始格式

        // 3. 【核心改动】执行 .grayscale() 操作将图片转为黑白，并输出 Buffer
        const grayscaleImageBuffer = await image.grayscale().toBuffer();

        // 4. 使用获取到的格式来构建正确的 MIME 类型
        const mimeType = `image/${format}`;

        // 5. 将处理后的图片发送给用户
        return h.img(grayscaleImageBuffer, mimeType);

      } catch (error) {
        // 记录错误日志
        ctx.logger('image-edit').warn('图片转为黑白失败:', error);
        // 向用户发送失败提示
        return '图片处理失败了，可能是图片太大或格式不受支持。';
      }
    });


  ctx.command('imageEdit.negate', '将图片颜色反相 (底片效果)').alias("图片编辑-反相")
    .action(async ({ session }, input) => {
      // 步骤 1: 获取图片。这段代码与之前的命令完全一致。
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      if (!imgList.length) {
        return '请在指令后附上图片，或回复一张图片。';
      }

      const imageUrl = imgList[0]?.attrs?.src;
      if (!imageUrl) {
        return '无法获取图片地址。';
      }

      try {
        // 步骤 2: 下载图片并准备处理
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' });
        const image = sharp(imageBuffer, { animated: true });
        const metadata = await image.metadata();
        const format = metadata.format;

        // 步骤 3: 【核心改动】执行 .negate() 操作将图片颜色反相
        // negate() 方法有一个可选参数可以控制是否只反相带 alpha 通道的像素
        // 这里我们使用默认行为，反相所有颜色
        const negatedImageBuffer = await image.negate().toBuffer();

        // 步骤 4: 准备并发送处理后的图片
        const mimeType = `image/${format}`;
        return h.img(negatedImageBuffer, mimeType);

      } catch (error) {
        // 步骤 5: 错误处理
        ctx.logger('image-edit').warn('图片颜色反相失败:', error);
        return '图片处理失败了，可能是图片太大或格式不受支持。';
      }
    });


  // ---------------------------------------------------------------- //
  // ###  图片模糊 (Blur) 命令 ###
  // ---------------------------------------------------------------- //
  ctx.command('imageEdit.blur', '对图片进行高斯模糊')
    .alias("图片编辑-模糊")
    // 添加 -s 或 --sigma 选项来控制模糊程度，默认值为 5
    .option('sigma', '-s <sigma:number>', { fallback: 5 })
    .action(async ({ session, options: options2 }, input) => {
      // 沿用您提供的图片获取逻辑
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      if (!imgList.length) {
        return '请在指令后附上图片，或回复一张图片。';
      }

      const imageUrl = imgList[0]?.attrs?.src;
      if (!imageUrl) {
        return '无法获取图片地址。';
      }

      // 从选项中获取模糊程度
      const sigma = options2['sigma'];

      try {
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' });
        const image = sharp(imageBuffer, { animated: true });
        const metadata = await image.metadata();
        const format = metadata.format;

        // 【核心改动】使用 .blur() 方法
        const blurredImageBuffer = await image.blur(sigma).toBuffer();

        const mimeType = `image/${format}`;
        return h.img(blurredImageBuffer, mimeType);
      } catch (error) {
        ctx.logger('image-edit').warn('图片模糊处理失败:', error);
        return '图片处理失败了，可能是图片太大或格式不受支持。';
      }
    });

  // ---------------------------------------------------------------- //
  // ###  图片锐化 (Sharpen) 命令 ###
  // ---------------------------------------------------------------- //
  ctx.command('imageEdit.sharpen', '对图片进行锐化处理')
    .alias("图片编辑-锐化")
    .action(async ({ session }, input) => { // 锐化可以不带参数，因此 action 里去掉 options
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      if (!imgList.length) {
        return '请在指令后附上图片，或回复一张图片。';
      }

      const imageUrl = imgList[0]?.attrs?.src;
      if (!imageUrl) {
        return '无法获取图片地址。';
      }

      try {
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' });
        const image = sharp(imageBuffer, { animated: true });
        const metadata = await image.metadata();
        const format = metadata.format;

        // 【核心改动】使用 .sharpen() 方法
        const sharpenedImageBuffer = await image.sharpen().toBuffer();

        const mimeType = `image/${format}`;
        return h.img(sharpenedImageBuffer, mimeType);
      } catch (error) {
        ctx.logger('image-edit').warn('图片锐化处理失败:', error);
        return '图片处理失败了，可能是图片太大或格式不受支持。';
      }
    });

  // ---------------------------------------------------------------- //
  // ###  图片着色 (Tint) 命令 ###
  // ---------------------------------------------------------------- //
  ctx.command('imageEdit.tint', '为图片添加指定色调。使用-c指定16进制颜色')
    .alias("图片编辑-着色")
    // 添加 -c 或 --color 选项来控制色调，默认为红色
    .option('color', '-c <color:string>', { fallback: '#FF0000' })
    .action(async ({ session, options: options2 }, input) => {
      const imgList = h.select(input, 'img').map((item) => h.image(item.attrs.src));

      if (!imgList.length) {
        return '请在指令后附上图片，或回复一张图片。';
      }

      const imageUrl = imgList[0]?.attrs?.src;
      if (!imageUrl) {
        return '无法获取图片地址。';
      }

      // 从选项中获取颜色值
      const color = options2['color'];

      try {
        const imageBuffer = await ctx.http.get(imageUrl, { responseType: 'arraybuffer' });
        const image = sharp(imageBuffer, { animated: true });
        const metadata = await image.metadata();
        const format = metadata.format;

        // 【核心改动】使用 .tint() 方法
        const tintedImageBuffer = await image.tint(color).toBuffer();

        const mimeType = `image/${format}`;
        return h.img(tintedImageBuffer, mimeType);
      } catch (error) {
        ctx.logger('image-edit').warn('图片着色处理失败:', error);
        return '图片处理失败了，可能是图片太大或格式不受支持。';
      }
    });
}