// Main app.js - modified to support user login, server-backed carts (if token present), and fallback localStorage.
// Replace BACKEND_URL with your deployed backend URL (example: https://manwears-backend.onrender.com)
const BACKEND_URL = "https://YOUR_BACKEND_URL"; // <-- CHANGE THIS after deploying backend

// DOM variables
const cartBtn = document.querySelector(".cart-btn");
const closeCartBtn = document.querySelector(".close-cart");
const clearCartBtn = document.querySelector(".clear-cart");
const cartDOM = document.querySelector(".cart");
const cartOverlay = document.querySelector(".cart-overlay");
const cartItems = document.querySelector(".cart-items");
const cartTotal = document.querySelector(".cart-total");
const cartContent = document.querySelector(".cart-content");
const productsDOM = document.querySelector(".products-center");

// cart 
let cart = [];
//buttons
let buttonsDOM =[];

// getting the products
class Products{
  async getProducts(){
      try{
          let result = await fetch("products.json");
          let data = await result.json();
          let products = data.items;
          products = products.map(item =>{
            const {title,price}= item.fields;
            const {id} = item.sys;
            const image =item.fields.image.fields.file.url;
            return {title,price,id,image}
          })
           return products;  
      }catch (error){
          console.log(error);
      }
   }
}
//display product
class UI{
   async displayProducts(products){
   let result ="";
   products.forEach(product => {
     result += `
     <article class="product">
               <div class="img-container">
                   <img src=${product.image} alt="product" class="product-img">
                   <button class="bag-btn" data-id=${product.id}>
                       <i class="fas fa-shopping-cart"></i>
                       add to cart
                   </button>
               </div> 
               <h3>${product.title}</h3>
               <h4>$${product.price}</h4>
      </article>  
     ` ; 
   }); 
 productsDOM.innerHTML = result;
   }
  getBagButtons(){
      const buttons = [...document.querySelectorAll(".bag-btn")];
      buttonsDOM = buttons;
      buttons.forEach(button => {
        let id =button.dataset.id;
        let inCart = cart.find(item =>item.id === id);
        if (inCart){
            button.innerText= "In cart";
            button.disabled = true;
        }

           button.addEventListener('click',(event)=>{
              event.target.innerText = "In cart";
              event.target.disabled = true;
              //get product from products
              let cartItem = {...Storage.getProduct(id),amount:1};
              //add product to the cart
              cart = [...cart,cartItem];
              //save cart (server or local)
              Storage.saveCart(cart );
              //set cart values
               this.setCartValues(cart);
              //display cart item
               this.addCardItem(cartItem);
              //show the cart
               this.showCart();
           });

      });
  } 
  setCartValues(cart){
      let tempTotal = 0;
      let itemsTotal=0;
      cart.map(item =>{
          tempTotal += item.price * item.amount;
          itemsTotal += item.amount;
      })
      cartTotal.innerText = parseFloat (tempTotal.toFixed(2));
      cartItems.innerText = itemsTotal;
  }
  addCardItem(item){
    const div = document.createElement('div');
    div.classList.add('cart-item');
      div.innerHTML =` <img src=${item.image} alt="product"> 
                      <div>
                          <h4>${item.title}</h4>
                          <h5>$${item.price}</h5>
                          <span class="remove-item" data-id=${item.id}>remove</span>
                      </div>
                      <div>
                          <i class="fas fa-chevron-up" data-id=${item.id}></i>
                          <p class="item-amount">${item.amount}</p>
                          <i class="fas fa-chevron-down" data-id=${item.id}></i>
                      </div> `;
      cartContent.appendChild(div);
  }
   showCart(){
     cartOverlay.classList.add('transparentBcg') ;
     cartDOM.classList.add('showCart');
   }
  setupApp(){
     // load cart from server if token exists otherwise from localStorage
     Storage.getCart().then(savedCart => {
       cart = savedCart || [];
       this.setCartValues(cart);
       this.populateCart(cart);
     }).catch(err => {
       console.error("Error loading cart:", err);
     });

     cartBtn.addEventListener('click',this.showCart);
     closeCartBtn.addEventListener('click',this.hideCart);
  } 
  populateCart(cart){
      cart.forEach(item => this.addCardItem(item));
  }
  hideCart(){
      cartOverlay.classList.remove('transparentBcg');
      cartDOM.classList.remove('showCart');
  }
  cartLogic(){
      //clear cart button
      clearCartBtn.addEventListener("click",()=>{this.clearCart();});
     //cart functionality 
      cartContent.addEventListener ('click',event=>{
      if(event.target.classList.contains('remove-item'))
      {
          let removeItem = event.target;
          let id = removeItem.dataset.id;
          cartContent.removeChild(removeItem.parentElement.parentElement); 
          this.removeItem(id);
      }  
      else if (event.target.classList.contains('fa-chevron-up')) 
      {
         let addAmount = event.target; 
         let id = addAmount.dataset.id;
         let tempItem = cart.find(item => item.id === id);
         tempItem.amount = tempItem.amount + 1;
         Storage.saveCart(cart);
         this.setCartValues(cart);
         addAmount.nextElementSibling.innerText =
         tempItem.amount;
      } 
      else if (event.target.classList.contains('fa-chevron-down')) 
      {
         let lowerAmount = event.target;
         let id = lowerAmount.dataset.id;
         let tempItem = cart.find(item => item.id === id);
         tempItem.amount = tempItem.amount - 1;
         if(tempItem.amount > 0){
             Storage.saveCart(cart);
             this.setCartValues(cart);
             lowerAmount.previousElementSibling.innerText = tempItem.amount;
         }
         else {
             cartContent.removeChild(lowerAmount.parentElement.parentElement);
             this.removeItem(id);
         }
      }
    });
  }
  clearCart(){
     let cartItems = cart.map(item =>item.id);
     cartItems.forEach(id => this.removeItem(id));
     while (cartContent.children.length > 0){
         cartContent.removeChild (cartContent.children[0]);
     }
     this.hideCart();
  }
  removeItem(id){
      cart = cart.filter(item => item.id !==id);
      this.setCartValues(cart);
      Storage.saveCart(cart);
      let button = this.getSingleButton(id);
      if(button){
        button.disabled = false;
        button.innerHTML = `<i class= "fas fa-shopping-cart"></i>add to cart`;
      }
  }
  getSingleButton(id){
     return buttonsDOM.find(button => button.dataset.id === id);
  }
}
//local storage / server storage abstraction
class Storage{
 static saveProducts(products){
     localStorage.setItem("products",JSON.stringify(products));
 }
 static getProduct(id){
    let products =JSON.parse(localStorage.getItem('products')) || [];
    return products.find(product => product.id=== id); 
 }
 static async saveCart(cart){
     const token = localStorage.getItem("token");
     if(token && BACKEND_URL !== "http://localhost:3000"){
       try{
         await fetch(BACKEND_URL + "/save-cart", {
           method:"POST",
           headers:{
             "Content-Type":"application/json",
             "Authorization": token
           },
           body: JSON.stringify({ cart })
         });
         return;
       }catch(err){
         console.warn("Failed to save remote cart, saving locally", err);
       }
     }
     localStorage.setItem('cart',JSON.stringify(cart));
 }
 static async getCart(){
    const token = localStorage.getItem("token");
    if(token && BACKEND_URL !== "http://localhost:3000"){
      try{
        let res = await fetch(BACKEND_URL + "/get-cart", {
          headers: { Authorization: token }
        });
        let data = await res.json();
        if(data && data.cart) return data.cart;
      }catch(err){
        console.warn("Failed to load remote cart, falling back to local", err);
      }
    }
    return localStorage.getItem('cart')?JSON.parse(localStorage.getItem('cart')):[];
 }
}

//
// Initialization
//
document.addEventListener("DOMContentLoaded", async ()=>{
 const ui= new UI();
 const products = new Products();
 //setup app
    ui.setupApp();
 //get all products
 products.getProducts().then(products => {
   ui.displayProducts(products)
   Storage.saveProducts(products);
 }).then(()=>{
     ui.getBagButtons();
     ui.cartLogic();
 });

 // user UI (show username / login state)
 (async function(){
   const loginLink = document.getElementById("loginLink");
   const registerLink = document.getElementById("registerLink");
   const usernameSpan = document.getElementById("username");
   const logoutBtn = document.getElementById("logoutBtn");
   const token = localStorage.getItem("token");
   if(!token) return;
   try{
     let res = await fetch(BACKEND_URL + "/me", { headers: { Authorization: token } });
     let data = await res.json();
     if(data && data.success){
       loginLink.style.display = "none";
       registerLink.style.display = "none";
       usernameSpan.style.display = "inline";
       usernameSpan.innerText = data.email;
       logoutBtn.style.display = "inline";
     }
   }catch(err){
     console.warn("Could not fetch user info", err);
   }

   logoutBtn.addEventListener("click", ()=>{
     localStorage.removeItem("token");
     location.reload();
   });
 })();

 // Shop now scroll
 document.getElementById("shopNow").addEventListener("click", ()=>{
   window.scrollTo({ top: document.querySelector('.products').offsetTop - 60, behavior: 'smooth'});
 });
});
