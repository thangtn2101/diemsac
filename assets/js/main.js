let painting_list = [];

document.addEventListener('DOMContentLoaded', () => {
    const gallery = document.querySelector('#highlight-gallery, #full-gallery');
    initScrollReveal();

    if (!gallery) return;

    fetch('./assets/json/paintings.json')
        .then(response => response.json())
        .then(data => {
            painting_list = data;

            if (!gallery.querySelector('[data-painting-id]')) {
                renderGallery(gallery.id === 'highlight-gallery' ? data.slice(0, 12) : data, gallery);
                initScrollReveal(gallery);
            }
        })
        .catch(error => console.error("Error loading paintings:", error));

    gallery.addEventListener('click', (event) => {
        const link = event.target.closest('[data-painting-id]');
        const id = Number(link?.dataset.paintingId);
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
            event.shiftKey || event.altKey || !painting_list.some(painting => painting.id === id)) return;
        event.preventDefault();
        openCanvas(id);
    });
});

function renderGallery(paintings, container) {
    container.innerHTML = '';
    paintings.forEach((painting, index) => {
        const item = document.createElement('a');
        const delayClass = `delay-${(index % 3) * 100 + 100}`; 
        item.className = `gallery-item reveal-zoom ${delayClass}`;
        item.href = painting.filename;
        item.dataset.paintingId = painting.id;
        
        item.innerHTML = `
            <img src="${painting.filename}" alt="${painting.title}" loading="lazy">
            <div class="gallery-item__overlay">
                <h3 class="gallery-item__title">${painting.title}</h3>
                <span class="gallery-item__subtitle">${painting.material} | ${painting.size || ''}</span>
            </div>
        `;
        container.appendChild(item);
    });
}

/*=============== CANVAS LOGIC ===============*/

function openCanvas(id) {
    const painting = painting_list.find(p => p.id === id);
    if (!painting) return;

    const image = document.getElementById("canvasImage");
    image.src = painting.filename;
    image.alt = painting.title;
    document.getElementById("canvasTitle").textContent = painting.title;
    document.getElementById("canvasSize").textContent = painting.size || "N/A";
    document.getElementById("canvasYear").textContent = painting.year || "N/A";
    document.getElementById("canvasMaterial").textContent = painting.material || "N/A";

    const popupEl = document.getElementById("canvasPopup");
    popupEl.classList.add("active");
    
    document.body.classList.add("no-scroll");
    document.documentElement.classList.add("no-scroll");
}

function closeCanvas() {
    const popupEl = document.getElementById("canvasPopup");
    
    // Nếu đang ở chế độ xem toàn màn hình (mobile)
    if (!popupEl) return;

    if (popupEl.classList.contains("fullscreen-mode")) {
        // Chỉ thoát chế độ fullscreen, trở về canvas bình thường
        popupEl.classList.remove("fullscreen-mode");
    } else {
        // Nếu ở màn hình canvas bình thường thì đóng hẳn popup
        popupEl.classList.remove("active");
        document.body.classList.remove("no-scroll");
        document.documentElement.classList.remove("no-scroll");
    }
}

document.addEventListener('keydown', function(e) {
    if (e.key === "Escape") closeCanvas();
});

document.addEventListener('DOMContentLoaded', () => {
    const imageContainer = document.querySelector('.canvas-image-container');
    if (imageContainer) {
        imageContainer.addEventListener('click', () => {
            // Chỉ áp dụng chức năng này trên màn hình điện thoại
            if (window.innerWidth <= 768) {
                const popupEl = document.getElementById('canvasPopup');
                popupEl.classList.toggle('fullscreen-mode');
            }
        });
    }
});

function initScrollReveal(container = document) {
    const revealElements = container.querySelectorAll('.reveal-up, .reveal-left, .reveal-right, .reveal-zoom');
    
    if (!('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('has-scroll-reveal');

    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                obs.unobserve(entry.target);
            }
        });
    }, { 
        threshold: 0.15,
        rootMargin: "0px 0px -50px 0px"
    });

    revealElements.forEach(el => observer.observe(el));
}


/*=============== CONTACT FORM LOGIC ===============*/
// Mail sending function for Contact Page
// Hàm kiểm tra định dạng Email hoặc Số điện thoại
function validateEmailOrPhone(value) {
    const trimmedValue = value.trim();
    // Kiểm tra xem chuỗi có toàn số hay không
    const isNumeric = /^\d+$/.test(trimmedValue);

    if (isNumeric) {
        // Nếu toàn số -> Kiểm tra định dạng SĐT Việt Nam (Bắt đầu bằng 0, gồm 10 số)
        const phoneRegex = /^0\d{9}$/;
        if (!phoneRegex.test(trimmedValue)) {
            return { isValid: false, message: "Số điện thoại không đúng định dạng" };
        }
    } else {
        // Nếu chứa ký tự chữ -> Kiểm tra định dạng Email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(trimmedValue)) {
            return { isValid: false, message: "Email không đúng định dạng" };
        }
    }
    
    return { isValid: true };
}

// Xóa thông báo lỗi khi người dùng bắt đầu nhập lại
document.addEventListener("DOMContentLoaded", () => {
    const emailInput = document.getElementById("email");
    if (emailInput) {
        emailInput.addEventListener("input", function() {
            this.classList.remove("input-error");
            document.getElementById("emailError").style.display = "none";
        });
    }
});

const captchaContainer = document.getElementById('contactCaptcha');
const captchaSiteKey = captchaContainer?.dataset.sitekey;
let captchaWidget;

if (captchaContainer) {
    document.getElementById('submitBtn').disabled = false;
    if (captchaSiteKey) {
        setCaptchaStatus('Đang tải CAPTCHA…');
        const script = document.createElement('script');
        window.renderContactCaptcha = () => {
            captchaWidget = grecaptcha.render(captchaContainer, {
                sitekey: captchaSiteKey,
                size: captchaContainer.clientWidth < 304 ? 'compact' : 'normal',
                callback: () => {
                    setCaptchaStatus('');
                },
                'expired-callback': () => setCaptchaStatus('Xác minh đã hết hạn. Vui lòng xác minh lại.'),
                'error-callback': () => setCaptchaStatus('Không thể xác minh. Vui lòng kiểm tra kết nối rồi tải lại trang.'),
            });
            setCaptchaStatus('Vui lòng hoàn thành xác minh để gửi tin nhắn.');
        };
        script.src = 'https://www.google.com/recaptcha/api.js?onload=renderContactCaptcha&render=explicit&hl=vi';
        script.onerror = () => setCaptchaStatus('Không tải được CAPTCHA. Vui lòng tải lại trang hoặc liên hệ trực tiếp.');
        document.head.appendChild(script);
    } else {
        setCaptchaStatus('CAPTCHA chưa được cấu hình. Vui lòng liên hệ qua điện thoại hoặc email.');
    }
}

function setCaptchaStatus(message) {
    document.getElementById('captchaStatus').textContent = message;
}

async function sendEmail(event) {
    event.preventDefault();

    const form = event.currentTarget;
    const emailInput = document.getElementById('email');
    const emailError = document.getElementById('emailError');
    const emailValue = emailInput.value.trim();
    const validation = validateEmailOrPhone(emailValue);
    if (!validation.isValid) {
        emailInput.classList.add('input-error');
        emailError.textContent = validation.message;
        emailError.style.display = 'block';
        emailInput.focus();
        return;
    }

    const submitBtn = document.getElementById('submitBtn');
    if (submitBtn.disabled) return;
    if (captchaWidget === undefined) {
        setCaptchaStatus(captchaSiteKey
            ? 'CAPTCHA chưa sẵn sàng. Vui lòng tải lại trang hoặc liên hệ trực tiếp.'
            : 'CAPTCHA chưa được cấu hình. Vui lòng liên hệ qua điện thoại hoặc email.');
        return;
    }
    const token = grecaptcha.getResponse(captchaWidget);
    if (!token) {
        setCaptchaStatus('Vui lòng hoàn thành xác minh để gửi tin nhắn.');
        return;
    }

    const originalBtnText = submitBtn.textContent;
    submitBtn.textContent = 'Đang gửi...';
    submitBtn.disabled = true;

    try {
        await emailjs.send('service_u43d1tp', 'template_ag3jlko', {
            cus_name: document.getElementById('name').value,
            cus_email: emailValue,
            message: document.getElementById('message').value,
            'g-recaptcha-response': token,
        }, { publicKey: 'FRDPJnoDQPA7Q2tEy' });

        form.reset();
        form.style.display = 'none';
        document.getElementById('successMessage').style.display = 'flex';
    } catch (error) {
        form.style.display = 'none';
        document.getElementById('errorMessage').style.display = 'flex';
    } finally {
        submitBtn.textContent = originalBtnText;
        submitBtn.disabled = false;
        setCaptchaStatus('Vui lòng xác minh lại trước khi gửi.');
        grecaptcha.reset(captchaWidget);
    }
}

// Hàm để nút "Thử lại" hoạt động
function resetFormView() {
    // Ẩn thông báo lỗi, hiện lại form
    document.getElementById("errorMessage").style.display = "none";
    document.getElementById("contactForm").style.display = "flex";
}

/*=============== MOBILE MENU TOGGLE ===============*/
const navToggle = document.createElement('div');
navToggle.className = 'nav__toggle';
navToggle.innerHTML = '<i class="ri-menu-line"></i>';
document.querySelector('.nav').appendChild(navToggle);

const navList = document.querySelector('.nav__list');
navToggle.addEventListener('click', () => {
    navList.classList.toggle('show-menu');
    navToggle.querySelector('i').classList.toggle('ri-menu-line');
    navToggle.querySelector('i').classList.toggle('ri-close-line');
});

/*=============== BROWSER SHORTCUTS ===============*/
document.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    const modifier = event.ctrlKey || event.metaKey;
    const inspectShortcut = modifier && (event.shiftKey || event.altKey) && ['i', 'j', 'c', 'k'].includes(key);
    if (key === 'f12' || (modifier && key === 'u') || inspectShortcut) {
        event.preventDefault();
    }
});

document.addEventListener('contextmenu', (event) => {
    if (!event.target.closest('input, textarea, [contenteditable]')) event.preventDefault();
});
