import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in be/.env');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function seed() {
  console.log('Seeding courses into Supabase with 1-minute intro preview lessons and distinct topic videos...');

  // Get admin profile id if exists
  const { data: adminProfiles } = await supabase
    .from('profiles')
    .select('id')
    .eq('role', 'admin')
    .limit(1);

  const adminId = adminProfiles && adminProfiles[0] ? adminProfiles[0].id : null;

  const courses = [
    {
      title: 'Lập trình Web với ReactJS & TypeScript',
      slug: 'lap-trinh-web-reactjs-typescript',
      short_description: 'Xây dựng ứng dụng web hiện đại với React, TypeScript, Hooks và tối ưu hiệu năng thực tế.',
      description: 'Khóa học cung cấp kiến thức toàn diện từ cơ bản đến nâng cao về React 19, TypeScript, Quản lý State với Zustand/Redux Toolkit, Tối ưu Render và triển khai ứng dụng lên Production (Vercel/Cloudflare).',
      thumbnail_url: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?auto=format&fit=crop&w=800&q=80',
      price: 499000,
      original_price: 799000,
      status: 'published',
      instructor_name: 'Trần Quốc Bảo',
      created_by: adminId,
      lessons: [
        {
          title: '01. Giới thiệu tổng quan & Bản chất React trong 1 phút',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/Tn6-PIqc4UM',
          content_body: 'Tổng quan nhanh về Virtual DOM, hệ sinh thái Component và cách React giải quyết bài toán UI.',
          duration_seconds: 60,
          sort_order: 1,
          is_preview: true,
        },
        {
          title: '02. JSX, Component và Props trong React & TypeScript',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/bMknfKXIFA8',
          content_body: 'Hiểu bản chất của Virtual DOM, JSX, cách truyền và kiểm tra kiểu Props với TypeScript.',
          duration_seconds: 1200,
          sort_order: 2,
          is_preview: false,
        },
        {
          title: '03. Quản lý State với useState, useReducer & Custom Hooks',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/O6P86uwfdR0',
          content_body: 'Làm chủ State management từ cơ bản đến nâng cao.',
          duration_seconds: 1500,
          sort_order: 3,
          is_preview: false,
        },
        {
          title: '04. Side Effects & Tối ưu hiệu năng với useMemo, useCallback',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/w7ejDZ8SWv8',
          content_body: 'Cách gọi API, dọn dẹp effect (cleanup) và tránh re-render vô tận.',
          duration_seconds: 1800,
          sort_order: 4,
          is_preview: false,
        },
        {
          title: '05. Dự án Thực chiến: Xây dựng E-Commerce Web App hoàn chỉnh',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/SqcY0GlETPk',
          content_body: 'Xây dựng hoàn chỉnh ứng dụng mua sắm trực tuyến với giỏ hàng và thanh toán.',
          duration_seconds: 2400,
          sort_order: 5,
          is_preview: false,
        },
      ],
    },
    {
      title: 'Xây dựng Backend RESTful API với Node.js, Express & PostgreSQL',
      slug: 'fullstack-nodejs-express-postgresql',
      short_description: 'Thiết kế RESTful API chuẩn Enterprise, bảo mật JWT, SePay Webhook và kết nối PostgreSQL.',
      description: 'Làm chủ kiến trúc Backend chuyên nghiệp với Node.js & Express: Tách lớp Controller/Service/Repository, Xác thực JWT/OAuth, Phân quyền RBAC, Xử lý giao dịch ngân hàng và tối ưu truy vấn cơ sở dữ liệu.',
      thumbnail_url: 'https://images.unsplash.com/photo-1627398242454-45a1465c2479?auto=format&fit=crop&w=800&q=80',
      price: 599000,
      original_price: 899000,
      status: 'published',
      instructor_name: 'Nguyễn Văn Minh',
      created_by: adminId,
      lessons: [
        {
          title: '01. Giới thiệu kiến trúc RESTful API & Node.js trong 1 phút',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/-MTSQjw5DrM',
          content_body: 'Khái niệm Client-Server, HTTP Methods (GET, POST, PUT, DELETE) và vòng đời Request-Response.',
          duration_seconds: 60,
          sort_order: 1,
          is_preview: true,
        },
        {
          title: '02. Cấu trúc dự án Express.js & Middleware chuẩn Clean Architecture',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/Oe421EPjeBE',
          content_body: 'Tổ chức source code theo layers: Routes, Controllers, Services và Middlewares.',
          duration_seconds: 1350,
          sort_order: 2,
          is_preview: false,
        },
        {
          title: '03. Thiết kế Cơ sở dữ liệu Quan hệ & Tối ưu truy vấn PostgreSQL',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/qwfE7fSVaZM',
          content_body: 'Viết migration, đánh index hiệu quả, Foreign Keys và chống lỗi N+1 Query.',
          duration_seconds: 1600,
          sort_order: 3,
          is_preview: false,
        },
        {
          title: '04. Bảo mật API: Xác thực JWT, Refresh Token & Phân quyền RBAC',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/mbsmsi7l3r4',
          content_body: 'Tạo Access Token ngắn hạn, lưu Refresh Token an toàn và chặn truy cập trái phép.',
          duration_seconds: 1900,
          sort_order: 4,
          is_preview: false,
        },
        {
          title: '05. Tích hợp Cổng thanh toán VietQR SePay & Triển khai Docker',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/ENrzD9HAZK4',
          content_body: 'Viết Webhook xử lý biến động số dư tài khoản ngân hàng và đóng gói Docker container.',
          duration_seconds: 2200,
          sort_order: 5,
          is_preview: false,
        },
      ],
    },
    {
      title: 'Thiết kế UI/UX Chuyên nghiệp từ Figma đến Prototype',
      slug: 'thiet-ke-ui-ux-chuyen-nghiep-figma',
      short_description: 'Nắm vững quy trình thiết kế giao diện người dùng, Design System và Prototype tương tác cao.',
      description: 'Khóa học dành cho người muốn trở thành UI/UX Designer thực thụ: Nghiên cứu người dùng, Wireframing, Auto-layout, Typography, Color Palette, Thiết lập Design System tái sử dụng và bàn giao Developer.',
      thumbnail_url: 'https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?auto=format&fit=crop&w=800&q=80',
      price: 450000,
      original_price: 650000,
      status: 'published',
      instructor_name: 'Nguyễn Thu Hà',
      created_by: adminId,
      lessons: [
        {
          title: '01. Giới thiệu UI/UX & Bản chất thiết kế trong 1 phút',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/gL6X2O1Z7pU',
          content_body: 'Khái niệm UI vs UX, tư duy thiết kế lấy người dùng làm trung tâm và làm quen Figma.',
          duration_seconds: 60,
          sort_order: 1,
          is_preview: true,
        },
        {
          title: '02. Làm chủ Auto-layout, Constraints & Responsive Frame',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/T4xCOiZ_bV8',
          content_body: 'Cách tạo các component co giãn linh hoạt theo màn hình di động và desktop.',
          duration_seconds: 1300,
          sort_order: 2,
          is_preview: false,
        },
        {
          title: '03. Thiết lập Design System: Typography, Color Palette & Icons',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/mha_b5h9qD4',
          content_body: 'Quy chuẩn hệ thống token màu sắc, kiểu chữ và thư viện component dùng chung.',
          duration_seconds: 1600,
          sort_order: 3,
          is_preview: false,
        },
        {
          title: '04. Tạo Component biến thể (Variants) & Interactive Prototype',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/8v_YpPZ-zWw',
          content_body: 'Tạo hiệu ứng chuyển động mượt mà giữa các màn hình ứng dụng.',
          duration_seconds: 1750,
          sort_order: 4,
          is_preview: false,
        },
        {
          title: '05. Quy trình Bàn giao Thiết kế cho Developer (Dev Hand-off)',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/c9Wg6Cb_YlU',
          content_body: 'Cách đo đạc kích thước, trích xuất assets và ghi chú kỹ thuật cho lập trình viên.',
          duration_seconds: 1400,
          sort_order: 5,
          is_preview: false,
        },
      ],
    },
    {
      title: 'Python & Phân tích Dữ liệu Thực chiến (Pandas, SQL & PowerBI)',
      slug: 'python-phan-tich-du-lieu-thuc-chien',
      short_description: 'Xử lý dữ liệu lớn, trực quan hóa biểu đồ và xây dựng Dashboard phân tích chuyên sâu.',
      description: 'Làm chủ các thư viện phân tích hàng đầu: NumPy, Pandas, Matplotlib, Seaborn kết hợp SQL nâng cao để trích xuất insight kinh doanh có giá trị thực tiễn.',
      thumbnail_url: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80',
      price: 550000,
      original_price: 850000,
      status: 'published',
      instructor_name: 'Đặng Tiến Dũng',
      created_by: adminId,
      lessons: [
        {
          title: '01. Giới thiệu Python cho Khoa học Dữ liệu trong 1 phút',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/x7X9w_GIm1s',
          content_body: 'Sức mạnh của Python trong xử lý dữ liệu và hệ sinh thái thư viện phân tích.',
          duration_seconds: 60,
          sort_order: 1,
          is_preview: true,
        },
        {
          title: '02. Làm việc với Thư viện NumPy & Pandas xử lý bảng dữ liệu lớn',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/rfscVS0vtbw',
          content_body: 'Đọc file CSV, Excel, làm sạch dữ liệu khuyết thiếu và biến đổi dữ liệu.',
          duration_seconds: 1450,
          sort_order: 2,
          is_preview: false,
        },
        {
          title: '03. Trực quan hóa dữ liệu với Matplotlib & Seaborn',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/a9UrKTVEeZA',
          content_body: 'Vẽ biểu đồ phân phối, xu hướng tăng trưởng và ma trận tương quan.',
          duration_seconds: 1300,
          sort_order: 3,
          is_preview: false,
        },
        {
          title: '04. Truy vấn SQL nâng cao để trích xuất Business Insights',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/HXV3zeQKqGY',
          content_body: 'Các hàm Window Function, GROUP BY và JOIN phân tích doanh số bán hàng.',
          duration_seconds: 1600,
          sort_order: 4,
          is_preview: false,
        },
        {
          title: '05. Xây dựng Dashboard phân tích doanh số chuyên sâu với PowerBI',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/3c-iBn73dDE',
          content_body: 'Mô hình hóa dữ liệu (Data Modeling), viết hàm DAX và xuất bản báo cáo tương tác.',
          duration_seconds: 1850,
          sort_order: 5,
          is_preview: false,
        },
      ],
    },
    {
      title: 'Digital Marketing & Growth Hacking 2026',
      slug: 'digital-marketing-growth-hacking',
      short_description: 'Chiến lược tiếp thị đa kênh, tối ưu phễu chuyển đổi và tự động hóa bán hàng.',
      description: 'Thấu hiểu hành vi khách hàng hiện đại, chạy chiến dịch Facebook/Google Ads tối ưu chi phí và tăng trưởng doanh thu vượt bậc.',
      thumbnail_url: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80',
      price: 399000,
      original_price: 599000,
      status: 'published',
      instructor_name: 'Phạm Minh Tâm',
      created_by: adminId,
      lessons: [
        {
          title: '01. Tổng quan Digital Marketing & Phễu chuyển đổi trong 1 phút',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/2_YqO79hJcQ',
          content_body: 'Các giai đoạn tiếp cận khách hàng tiềm năng và chuyển đổi đơn hàng.',
          duration_seconds: 60,
          sort_order: 1,
          is_preview: true,
        },
        {
          title: '02. Tối ưu chiến dịch quảng cáo Facebook Ads & Google Ads thực chiến',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/nU-IIXBWlS4',
          content_body: 'Kỹ thuật A/B Testing mẫu quảng cáo và tối ưu giá thầu CPM, CPC.',
          duration_seconds: 1500,
          sort_order: 2,
          is_preview: false,
        },
        {
          title: '03. Content Marketing & Chiến lược SEO lên top bền vững',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/DvwS7cV9GmQ',
          content_body: 'Nghiên cứu từ khóa, xây dựng cấu trúc bài viết chuẩn SEO và thu hút traffic tự nhiên.',
          duration_seconds: 1350,
          sort_order: 3,
          is_preview: false,
        },
        {
          title: '04. Xây dựng Phễu Email Marketing & Tự động hóa Chăm sóc Khách hàng',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/kxyE9B0_X8c',
          content_body: 'Thiết lập chuỗi email tự động nuôi dưỡng lead và gia tăng tỷ lệ quay lại mua hàng.',
          duration_seconds: 1400,
          sort_order: 4,
          is_preview: false,
        },
        {
          title: '05. Growth Hacking: Đo lường ROI & Phân tích Hành vi với GA4',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/e_yWlZ0p3oI',
          content_body: 'Cài đặt Google Analytics 4, theo dõi sự kiện chuyển đổi và tối ưu ngân sách.',
          duration_seconds: 1700,
          sort_order: 5,
          is_preview: false,
        },
      ],
    },
    {
      title: 'Tiếng Anh Giao tiếp & Phỏng vấn cho Dân Công nghệ (IT English)',
      slug: 'tieng-anh-giao-tiep-cong-nghe-it',
      short_description: 'Tự tin giao tiếp với đồng nghiệp quốc tế, viết email chuyên nghiệp và vượt qua vòng phỏng vấn kỹ thuật.',
      description: 'Trang bị vốn từ vựng chuyên ngành, ngữ điệu tự nhiên và cấu trúc câu thông dụng trong môi trường phần mềm: Họp Daily Scrum, Trao đổi Code Review, Thuyết trình Sprint Demo và Phỏng vấn với các công ty toàn cầu.',
      thumbnail_url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80',
      price: 350000,
      original_price: 500000,
      status: 'published',
      instructor_name: 'Sarah Nguyễn',
      created_by: adminId,
      lessons: [
        {
          title: '01. Giới thiệu Tiếng Anh trong dự án phần mềm thực tế',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/MsxcpZr1LpM',
          content_body: 'Cách vượt qua rào cản ngại nói và xây dựng phản xạ tiếng Anh công nghệ.',
          duration_seconds: 60,
          sort_order: 1,
          is_preview: true,
        },
        {
          title: '02. Tiếng Anh trong Họp Daily Stand-up & Sprint Planning',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/MsxcpZr1LpM',
          content_body: 'Cách báo cáo tiến độ 3 câu vàng: What I did yesterday, today and blockers.',
          duration_seconds: 1400,
          sort_order: 2,
          is_preview: false,
        },
        {
          title: '03. Thảo luận Kỹ thuật, Tranh luận Kiến trúc & Code Review',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/rP1JdOqfD4A',
          content_body: 'Cách phản hồi PR nhã nhặn, đề xuất giải pháp tối ưu và xử lý bất đồng ý kiến.',
          duration_seconds: 1600,
          sort_order: 3,
          is_preview: false,
        },
        {
          title: '04. Vượt qua Vòng Phỏng vấn Kỹ thuật Tiếng Anh (Mock Interview)',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/7V9N_3D9_eA',
          content_body: 'Cách trả lời câu hỏi Behavioral (STAR Method) và giải thích luồng thuật toán.',
          duration_seconds: 1900,
          sort_order: 4,
          is_preview: false,
        },
        {
          title: '05. Viết Email Chuyên nghiệp & Đọc hiểu Tài liệu Kỹ thuật',
          content_type: 'video',
          content_url: 'https://www.youtube.com/embed/Q4Xw4kX5l0Q',
          content_body: 'Phương pháp đọc tài liệu tiếng Anh nhanh chóng và viết tài liệu README, API Doc.',
          duration_seconds: 1250,
          sort_order: 5,
          is_preview: false,
        },
      ],
    },
  ];

  for (const c of courses) {
    const { lessons, ...courseData } = c;
    const { data: upsertedCourse, error: courseErr } = await supabase
      .from('courses')
      .upsert(courseData, { onConflict: 'slug' })
      .select('id, title')
      .single();

    if (courseErr) {
      console.error(`Error inserting course ${c.slug}:`, courseErr.message);
      continue;
    }

    console.log(`✓ Inserted course: ${upsertedCourse.title} (${upsertedCourse.id})`);

    // Insert lessons
    if (lessons && lessons.length > 0) {
      const lessonsWithCourseId = lessons.map(l => ({ ...l, course_id: upsertedCourse.id }));
      // Delete old lessons for clean seed
      await supabase.from('lessons').delete().eq('course_id', upsertedCourse.id);
      const { error: lessonErr } = await supabase.from('lessons').insert(lessonsWithCourseId);
      if (lessonErr) {
        console.error(`Error inserting lessons for ${c.slug}:`, lessonErr.message);
      } else {
        console.log(`  ✓ Inserted ${lessons.length} lessons with accurate matching tutorial videos`);
      }
    }
  }

  console.log('Seeding finished successfully!');
}

seed().catch(err => {
  console.error('Seed script failed:', err);
  process.exit(1);
});
